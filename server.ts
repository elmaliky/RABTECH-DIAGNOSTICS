import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import JSZip from 'jszip';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_ROLE_PERMISSIONS,
  createSession,
  getSession,
  hasPermission,
  hashPassword,
  isStaffRole,
  revokeSession,
  updateSessionUser,
  verifyPassword,
} from './server/auth.ts';
import {
  UPLOADS_DIR,
  appendAudit,
  generateId,
  generateReference,
  loadDatabase,
  pushNotification,
  sanitizePatient,
  sanitizeStaff,
  saveDatabase,
} from './server/store.ts';
import type {
  AnalyticsSummary,
  AuthUser,
  Booking,
  BookingStatus,
  LabOrder,
  LabOrderResultItem,
  OrderStatus,
  StaffPermission,
  StaffRole,
} from './src/types/models.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const app = express();

app.use(express.json({ limit: '8mb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
      sessionToken?: string;
    }
  }
}

// ---------- Helpers ----------

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function safeString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function safeNumber(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return undefined;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const user = getSession(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  req.sessionToken = token;
  next();
}

function requireStaff(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role === 'patient') {
      res.status(403).json({ error: 'Staff authorisation required.' });
      return;
    }
    next();
  });
}

function requirePerm(permission: StaffPermission) {
  return (req: Request, res: Response, next: NextFunction): void => {
    requireStaff(req, res, () => {
      if (!hasPermission(req.authUser ?? null, permission)) {
        res.status(403).json({ error: `Missing permission: ${permission}` });
        return;
      }
      next();
    });
  };
}

function buildStaffAuthUser(staff: {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: StaffRole;
  designation: string;
  departmentId: string;
  permissions: StaffPermission[];
  isDemoRecord?: boolean;
}): AuthUser {
  return {
    id: staff.id,
    userId: staff.userId,
    fullName: staff.fullName,
    email: staff.email,
    role: staff.role,
    designation: staff.designation,
    departmentId: staff.departmentId,
    permissions: staff.permissions,
    isDemoRecord: staff.isDemoRecord,
  };
}

function buildPatientAuthUser(patient: {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  patientCode: string;
  isDemoRecord?: boolean;
}): AuthUser {
  return {
    id: patient.id,
    userId: patient.userId,
    fullName: patient.fullName,
    email: patient.email,
    role: 'patient',
    patientCode: patient.patientCode,
    permissions: [],
    isDemoRecord: patient.isDemoRecord,
  };
}

const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

function saveUploadedBase64(dataUrl: string, originalName: string): { url: string; filename: string; name: string } {
  const match = dataUrl.match(/^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Invalid file format. Please upload a PNG, JPG, WebP, SVG, or PDF file.');
  }
  const mimeType = match[1].toLowerCase();
  const ext = ALLOWED_UPLOAD_TYPES[mimeType];
  if (!ext) {
    throw new Error('Unsupported file type. Allowed formats: PNG, JPG, WebP, SVG, and PDF.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    throw new Error('File exceeds the 4 MB upload limit.');
  }
  if (ext === '.svg') {
    const content = buffer.toString('utf8');
    if (/<script|on\w+\s*=|javascript:/i.test(content)) {
      throw new Error('SVG contains disallowed scripting content.');
    }
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload target path.');
  }
  fs.writeFileSync(resolved, buffer);
  return {
    url: `/api/uploads/${filename}`,
    filename,
    name: safeString(originalName || filename, 120),
  };
}

// ---------- Safe Uploaded Asset Serving ----------

app.get('/api/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.svg') {
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'");
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// ---------- Public Non-PII Endpoints ----------

app.get('/api/public/bootstrap', (_req, res) => {
  const db = loadDatabase();
  res.json({
    settings: db.settings,
    services: db.services.filter((s) => s.active),
    tests: db.tests.filter((t) => t.active),
    packages: db.packages.filter((p) => p.active),
    research: db.research.filter((r) => r.status === 'published'),
    articles: db.articles.filter((a) => a.status === 'published'),
  });
});

app.post('/api/public/bookings', (req, res) => {
  const db = loadDatabase();
  const patientName = safeString(req.body.patientName, 120);
  const phone = safeString(req.body.phone, 40);
  const email = safeString(req.body.email, 120);
  const preferredDate = safeString(req.body.preferredDate, 20);
  const preferredTime = safeString(req.body.preferredTime, 20);
  const notes = safeString(req.body.notes, 800);
  const packageId = safeString(req.body.packageId, 60);
  const rawTestIds: unknown[] = Array.isArray(req.body.testIds) ? req.body.testIds : [];
  const testIds = rawTestIds.map((id) => safeString(id, 60)).filter(Boolean);

  if (!patientName || !phone || !email || !preferredDate || !preferredTime) {
    res.status(400).json({ error: 'Please complete all required booking fields.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const selectedPackage = packageId ? db.packages.find((p) => p.id === packageId && p.active) : undefined;
  const selectedTests = db.tests.filter((t) => testIds.includes(t.id) && t.active);

  if (!selectedPackage && selectedTests.length === 0) {
    res.status(400).json({ error: 'Please select at least one laboratory test or a health screening package.' });
    return;
  }

  const tokenUser = getSession(extractToken(req));
  const linkedPatientId = tokenUser?.role === 'patient' ? tokenUser.id : undefined;

  const estimatedAmount =
    (selectedPackage?.price ?? 0) +
    selectedTests.reduce((sum, t) => sum + t.price, 0);

  const now = new Date().toISOString();
  const booking: Booking = {
    id: generateId('bkg'),
    reference: generateReference('RBT'),
    patientId: linkedPatientId,
    patientName,
    phone,
    email,
    testIds: selectedTests.map((t) => t.id),
    testNames: selectedTests.map((t) => t.name),
    packageId: selectedPackage?.id,
    packageName: selectedPackage?.name,
    preferredDate,
    preferredTime,
    notes,
    estimatedAmount,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    isDemoRecord: false,
  };

  db.bookings.unshift(booking);
  pushNotification(db, {
    recipientType: 'admin',
    recipientId: 'all',
    title: 'New Booking Request Submitted',
    message: `${booking.reference} from ${patientName} for ${preferredDate} at ${preferredTime} is awaiting review.`,
  });
  if (linkedPatientId) {
    pushNotification(db, {
      recipientType: 'patient',
      recipientId: linkedPatientId,
      title: 'Booking Request Received',
      message: `Your request ${booking.reference} has been received and is pending laboratory confirmation.`,
    });
  }
  appendAudit(db, {
    actorId: tokenUser?.id ?? 'guest',
    actorName: tokenUser?.fullName ?? patientName,
    actorRole: tokenUser?.role ?? 'guest',
    action: 'BOOKING_SUBMITTED',
    entity: 'Booking',
    entityId: booking.id,
    details: `Submitted pending booking request ${booking.reference}.`,
  });
  saveDatabase(db);

  res.status(201).json({
    booking: {
      id: booking.id,
      reference: booking.reference,
      status: booking.status,
      preferredDate: booking.preferredDate,
      preferredTime: booking.preferredTime,
      packageName: booking.packageName,
      testNames: booking.testNames,
      estimatedAmount: booking.estimatedAmount,
      patientName: booking.patientName,
      email: booking.email,
      createdAt: booking.createdAt,
    },
    message:
      'Your booking request has been submitted and is currently pending confirmation by our team.',
  });
});

app.post('/api/public/contact', (req, res) => {
  const db = loadDatabase();
  const name = safeString(req.body.name, 120);
  const email = safeString(req.body.email, 120);
  const phone = safeString(req.body.phone, 40);
  const subject = safeString(req.body.subject, 160);
  const message = safeString(req.body.message, 2000);

  if (!name || !email || !subject || !message) {
    res.status(400).json({ error: 'Please complete name, email, subject, and message.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const record = {
    id: generateId('msg'),
    name,
    email,
    phone,
    subject,
    message,
    status: 'new' as const,
    createdAt: new Date().toISOString(),
  };
  db.messages.unshift(record);
  pushNotification(db, {
    recipientType: 'admin',
    recipientId: 'all',
    title: 'New Contact Inquiry',
    message: `${name}: ${subject}`,
  });
  saveDatabase(db);
  res.status(201).json({ ok: true, id: record.id });
});

// ---------- Authentication Endpoints ----------

app.post('/api/auth/login', (req, res) => {
  const db = loadDatabase();
  const identifier = safeString(req.body.identifier, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const portal = safeString(req.body.portal, 20); // 'patient' | 'staff' | 'any'

  if (!identifier || !password) {
    res.status(400).json({ error: 'User ID / email and password are required.' });
    return;
  }

  if (portal !== 'patient') {
    const matchedStaff = db.staff.find(
      (s) =>
        s.active &&
        (s.userId.toLowerCase() === identifier || s.email.toLowerCase() === identifier)
    );
    if (matchedStaff && verifyPassword(password, matchedStaff.passwordHash)) {
      const authUser = buildStaffAuthUser(matchedStaff);
      const token = createSession(authUser);
      appendAudit(db, {
        actorId: matchedStaff.id,
        actorName: matchedStaff.fullName,
        actorRole: matchedStaff.role,
        action: 'AUTH_LOGIN',
        entity: 'Staff',
        entityId: matchedStaff.id,
        details: `Staff login (${matchedStaff.role}).`,
      });
      saveDatabase(db);
      res.json({ token, user: authUser });
      return;
    }
  }

  if (portal !== 'staff') {
    const matchedPatient = db.patients.find(
      (p) =>
        p.active &&
        (p.userId.toLowerCase() === identifier ||
          p.email.toLowerCase() === identifier ||
          p.patientCode.toLowerCase() === identifier)
    );
    if (matchedPatient && verifyPassword(password, matchedPatient.passwordHash)) {
      const authUser = buildPatientAuthUser(matchedPatient);
      const token = createSession(authUser);
      appendAudit(db, {
        actorId: matchedPatient.id,
        actorName: matchedPatient.fullName,
        actorRole: 'patient',
        action: 'AUTH_LOGIN',
        entity: 'Patient',
        entityId: matchedPatient.id,
        details: `Patient portal sign-in (${matchedPatient.patientCode}).`,
      });
      saveDatabase(db);
      res.json({ token, user: authUser });
      return;
    }
  }

  res.status(401).json({ error: 'Invalid credentials. Please verify your User ID and password.' });
});

app.post('/api/auth/register-patient', (req, res) => {
  const db = loadDatabase();
  const fullName = safeString(req.body.fullName, 120);
  const email = safeString(req.body.email, 120).toLowerCase();
  const phone = safeString(req.body.phone, 40);
  const dateOfBirth = safeString(req.body.dateOfBirth, 20);
  const genderRaw = safeString(req.body.gender, 30);
  const address = safeString(req.body.address, 250);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!fullName || !email || !phone || !password) {
    res.status(400).json({ error: 'Full name, email, phone number, and password are required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  const existing = db.patients.find((p) => p.email.toLowerCase() === email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }

  const allowedGenders = ['Male', 'Female', 'Other', 'Prefer not to say'] as const;
  const gender = allowedGenders.includes(genderRaw as (typeof allowedGenders)[number])
    ? (genderRaw as (typeof allowedGenders)[number])
    : 'Prefer not to say';

  const patientCode = `RBT-P-${crypto.randomInt(2000, 9999)}`;
  const userId = email.split('@')[0].replace(/[^a-z0-9._-]/gi, '').slice(0, 24) + crypto.randomInt(10, 99);

  const newPatient = {
    id: generateId('pat'),
    patientCode,
    userId,
    fullName,
    email,
    phone,
    dateOfBirth: dateOfBirth || '',
    gender,
    address,
    active: true,
    isDemoRecord: false,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };

  db.patients.unshift(newPatient);
  // Link any existing bookings submitted with the same email
  for (const b of db.bookings) {
    if (!b.patientId && b.email.toLowerCase() === email) {
      b.patientId = newPatient.id;
    }
  }
  pushNotification(db, {
    recipientType: 'patient',
    recipientId: newPatient.id,
    title: 'Welcome to Rabtech Patient Portal',
    message: `Your Patient ID is ${patientCode}. Released laboratory reports will appear securely in your portal.`,
  });
  appendAudit(db, {
    actorId: newPatient.id,
    actorName: newPatient.fullName,
    actorRole: 'patient',
    action: 'PATIENT_REGISTERED',
    entity: 'Patient',
    entityId: newPatient.id,
    details: `Self-registered patient account ${patientCode}.`,
  });
  saveDatabase(db);

  const authUser = buildPatientAuthUser(newPatient);
  const token = createSession(authUser);
  res.status(201).json({ token, user: authUser, patient: sanitizePatient(newPatient) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.authUser });
});

app.post('/api/auth/logout', (req, res) => {
  revokeSession(extractToken(req));
  res.json({ ok: true });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const db = loadDatabase();
  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  if (!currentPassword || newPassword.length < 8) {
    res.status(400).json({ error: 'Enter your current password and a new password of at least 8 characters.' });
    return;
  }

  const user = req.authUser!;
  if (user.role === 'patient') {
    const record = db.patients.find((p) => p.id === user.id);
    if (!record || !verifyPassword(currentPassword, record.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    record.passwordHash = hashPassword(newPassword);
  } else {
    const record = db.staff.find((s) => s.id === user.id);
    if (!record || !verifyPassword(currentPassword, record.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    record.passwordHash = hashPassword(newPassword);
  }

  appendAudit(db, {
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'PASSWORD_CHANGED',
    entity: user.role === 'patient' ? 'Patient' : 'Staff',
    entityId: user.id,
    details: 'Account password updated securely.',
  });
  saveDatabase(db);
  res.json({ ok: true });
});

// ---------- Patient Portal Endpoints ----------

app.get('/api/patient/dashboard', requireAuth, (req, res) => {
  const user = req.authUser!;
  if (user.role !== 'patient') {
    res.status(403).json({ error: 'Patient account required.' });
    return;
  }
  const db = loadDatabase();
  const profile = db.patients.find((p) => p.id === user.id);
  if (!profile) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }
  // Strictly expose ONLY released/approved laboratory reports to patients!
  const releasedOrders = db.orders.filter(
    (o) => o.patientId === user.id && o.status === 'released'
  );
  const activeOrders = db.orders
    .filter((o) => o.patientId === user.id && o.status !== 'released')
    .map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      departmentName: o.departmentName,
      specimenType: o.specimenType,
      collectionDate: o.collectionDate,
      status: o.status,
      testNames: o.items.map((i) => i.testName),
    }));
  const bookings = db.bookings.filter(
    (b) => b.patientId === user.id || b.email.toLowerCase() === profile.email.toLowerCase()
  );
  const notifications = db.notifications.filter(
    (n) => n.recipientType === 'patient' && n.recipientId === user.id
  );

  res.json({
    profile: sanitizePatient(profile),
    releasedOrders,
    activeOrders,
    bookings,
    notifications,
  });
});

app.put('/api/patient/profile', requireAuth, (req, res) => {
  const user = req.authUser!;
  if (user.role !== 'patient') {
    res.status(403).json({ error: 'Patient account required.' });
    return;
  }
  const db = loadDatabase();
  const profile = db.patients.find((p) => p.id === user.id);
  if (!profile) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }
  const fullName = safeString(req.body.fullName, 120);
  const phone = safeString(req.body.phone, 40);
  const address = safeString(req.body.address, 250);
  const dateOfBirth = safeString(req.body.dateOfBirth, 20);
  const emergencyContact = safeString(req.body.emergencyContact, 140);
  if (fullName) profile.fullName = fullName;
  if (phone) profile.phone = phone;
  profile.address = address;
  profile.dateOfBirth = dateOfBirth;
  profile.emergencyContact = emergencyContact;

  updateSessionUser(buildPatientAuthUser(profile));
  appendAudit(db, {
    actorId: profile.id,
    actorName: profile.fullName,
    actorRole: 'patient',
    action: 'PROFILE_UPDATED',
    entity: 'Patient',
    entityId: profile.id,
    details: 'Patient updated personal contact details.',
  });
  saveDatabase(db);
  res.json({ profile: sanitizePatient(profile), user: buildPatientAuthUser(profile) });
});

app.post('/api/patient/notifications/:id/read', requireAuth, (req, res) => {
  const db = loadDatabase();
  const note = db.notifications.find(
    (n) => n.id === req.params.id && n.recipientType === 'patient' && n.recipientId === req.authUser!.id
  );
  if (note) {
    note.read = true;
    saveDatabase(db);
  }
  res.json({ ok: true });
});

// ---------- Staff & Admin Endpoints ----------

function computeAnalytics(): AnalyticsSummary {
  const db = loadDatabase();
  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;
  const sevenDays = 7 * oneDay;
  const thirtyDays = 30 * oneDay;

  const dailyBookings = db.bookings.filter((b) => now - new Date(b.createdAt).getTime() <= oneDay).length;
  const weeklyBookings = db.bookings.filter((b) => now - new Date(b.createdAt).getTime() <= sevenDays).length;
  const monthlyBookings = db.bookings.filter((b) => now - new Date(b.createdAt).getTime() <= thirtyDays).length;
  const pendingBookings = db.bookings.filter((b) => b.status === 'pending').length;

  const completedInvestigations = db.orders.filter(
    (o) => o.status === 'approved' || o.status === 'released'
  ).length;
  const pendingInvestigations = db.orders.length - completedInvestigations;

  const totalRevenue =
    db.orders.reduce((sum, o) => sum + o.totalAmount, 0) +
    db.bookings
      .filter((b) => b.status === 'approved' || b.status === 'completed')
      .reduce((sum, b) => sum + b.estimatedAmount, 0);

  // Build 7-day trend
  const bookingsByDay: Array<{ date: string; count: number; revenue: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * oneDay);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    const dayBookings = db.bookings.filter((b) => b.createdAt.slice(0, 10) === key);
    const dayOrders = db.orders.filter((o) => o.createdAt.slice(0, 10) === key);
    bookingsByDay.push({
      date: label,
      count: dayBookings.length + dayOrders.length,
      revenue:
        dayBookings.reduce((s, b) => s + b.estimatedAmount, 0) +
        dayOrders.reduce((s, o) => s + o.totalAmount, 0),
    });
  }

  // Test frequency
  const testCounts = new Map<string, { count: number; revenue: number }>();
  for (const order of db.orders) {
    for (const item of order.items) {
      const prev = testCounts.get(item.testName) ?? { count: 0, revenue: 0 };
      const testMeta = db.tests.find((t) => t.id === item.testId);
      testCounts.set(item.testName, {
        count: prev.count + 1,
        revenue: prev.revenue + (testMeta?.price ?? 0),
      });
    }
  }
  for (const booking of db.bookings) {
    for (const tName of booking.testNames) {
      const prev = testCounts.get(tName) ?? { count: 0, revenue: 0 };
      const testMeta = db.tests.find((t) => t.name === tName);
      testCounts.set(tName, {
        count: prev.count + 1,
        revenue: prev.revenue + (testMeta?.price ?? 0),
      });
    }
  }
  const mostRequestedTests = Array.from(testCounts.entries())
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const deptCounts = new Map<string, number>();
  for (const o of db.orders) {
    deptCounts.set(o.departmentName, (deptCounts.get(o.departmentName) ?? 0) + 1);
  }
  const departmentVolume = Array.from(deptCounts.entries()).map(([department, count]) => ({
    department,
    count,
  }));

  const statusCounts = new Map<string, number>();
  for (const b of db.bookings) {
    statusCounts.set(b.status, (statusCounts.get(b.status) ?? 0) + 1);
  }
  const statusBreakdown = Array.from(statusCounts.entries()).map(([name, count]) => ({ name, count }));

  return {
    totalPatients: db.patients.length,
    totalTests: db.tests.length,
    totalOrders: db.orders.length,
    completedInvestigations,
    pendingInvestigations,
    totalBookings: db.bookings.length,
    dailyBookings,
    weeklyBookings,
    monthlyBookings,
    pendingBookings,
    totalRevenue,
    bookingsByDay,
    statusBreakdown,
    mostRequestedTests,
    departmentVolume,
  };
}

app.get('/api/staff/workspace', requireStaff, (req, res) => {
  const db = loadDatabase();
  const user = req.authUser!;

  const payload: Record<string, unknown> = {
    user,
    settings: db.settings,
    services: db.services,
    tests: db.tests,
    packages: db.packages,
    notifications: db.notifications.filter(
      (n) => n.recipientType === 'admin' || (n.recipientType === 'staff' && (n.recipientId === 'all' || n.recipientId === user.id))
    ),
  };

  if (hasPermission(user, 'patients:read')) {
    payload.patients = db.patients.map(sanitizePatient);
  }
  if (hasPermission(user, 'bookings:manage')) {
    payload.bookings = db.bookings;
  }
  if (
    hasPermission(user, 'specimens:manage') ||
    hasPermission(user, 'results:enter') ||
    hasPermission(user, 'results:approve')
  ) {
    payload.orders =
      user.role === 'admin' || user.role === 'supervisor' || user.departmentId === 'all'
        ? db.orders
        : db.orders.filter((o) => o.departmentId === user.departmentId);
  }
  if (hasPermission(user, 'qc:manage')) {
    payload.qcRecords = db.qcRecords;
  }
  if (hasPermission(user, 'staff:manage')) {
    payload.staff = db.staff.map(sanitizeStaff);
  }
  if (hasPermission(user, 'website:manage')) {
    payload.research = db.research;
    payload.articles = db.articles;
    payload.messages = db.messages;
  }
  if (hasPermission(user, 'analytics:view')) {
    payload.analytics = computeAnalytics();
  }
  if (hasPermission(user, 'audit:view')) {
    payload.auditLogs = db.auditLogs.slice(0, 120);
  }

  res.json(payload);
});

// Patient management
app.post('/api/staff/patients', requirePerm('patients:write'), (req, res) => {
  const db = loadDatabase();
  const fullName = safeString(req.body.fullName, 120);
  const email = safeString(req.body.email, 120).toLowerCase();
  const phone = safeString(req.body.phone, 40);
  const dateOfBirth = safeString(req.body.dateOfBirth, 20);
  const genderRaw = safeString(req.body.gender, 30);
  const address = safeString(req.body.address, 250);
  const bloodGroup = safeString(req.body.bloodGroup, 10);
  const emergencyContact = safeString(req.body.emergencyContact, 140);
  const initialPassword =
    typeof req.body.password === 'string' && req.body.password.length >= 8
      ? req.body.password
      : crypto.randomBytes(8).toString('base64url');

  if (!fullName || !email || !phone) {
    res.status(400).json({ error: 'Full name, email, and phone number are required.' });
    return;
  }
  if (db.patients.some((p) => p.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'Patient with this email already exists.' });
    return;
  }

  const allowedGenders = ['Male', 'Female', 'Other', 'Prefer not to say'] as const;
  const gender = allowedGenders.includes(genderRaw as (typeof allowedGenders)[number])
    ? (genderRaw as (typeof allowedGenders)[number])
    : 'Prefer not to say';

  const patientCode = `RBT-P-${crypto.randomInt(2000, 9999)}`;
  const userId = email.split('@')[0].replace(/[^a-z0-9._-]/gi, '').slice(0, 20) + crypto.randomInt(10, 99);
  const patient = {
    id: generateId('pat'),
    patientCode,
    userId,
    fullName,
    email,
    phone,
    dateOfBirth,
    gender,
    address,
    bloodGroup,
    emergencyContact,
    active: true,
    isDemoRecord: false,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(initialPassword),
  };
  db.patients.unshift(patient);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'PATIENT_CREATED',
    entity: 'Patient',
    entityId: patient.id,
    details: `Registered patient ${patient.patientCode} (${patient.fullName}).`,
  });
  saveDatabase(db);
  res.status(201).json({
    patient: sanitizePatient(patient),
    temporaryPassword: typeof req.body.password === 'string' && req.body.password.length >= 8 ? undefined : initialPassword,
  });
});

app.put('/api/staff/patients/:id', requirePerm('patients:write'), (req, res) => {
  const db = loadDatabase();
  const patient = db.patients.find((p) => p.id === req.params.id);
  if (!patient) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }
  if (typeof req.body.fullName === 'string' && req.body.fullName.trim()) {
    patient.fullName = safeString(req.body.fullName, 120);
  }
  if (typeof req.body.phone === 'string') patient.phone = safeString(req.body.phone, 40);
  if (typeof req.body.address === 'string') patient.address = safeString(req.body.address, 250);
  if (typeof req.body.dateOfBirth === 'string') patient.dateOfBirth = safeString(req.body.dateOfBirth, 20);
  if (typeof req.body.bloodGroup === 'string') patient.bloodGroup = safeString(req.body.bloodGroup, 10);
  if (typeof req.body.emergencyContact === 'string') patient.emergencyContact = safeString(req.body.emergencyContact, 140);
  if (typeof req.body.active === 'boolean') patient.active = req.body.active;

  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'PATIENT_UPDATED',
    entity: 'Patient',
    entityId: patient.id,
    details: `Updated record for ${patient.patientCode}.`,
  });
  saveDatabase(db);
  res.json({ patient: sanitizePatient(patient) });
});

// Booking management
app.patch('/api/staff/bookings/:id', requirePerm('bookings:manage'), (req, res) => {
  const db = loadDatabase();
  const booking = db.bookings.find((b) => b.id === req.params.id);
  if (!booking) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  const allowedStatuses: BookingStatus[] = ['pending', 'approved', 'rescheduled', 'cancelled', 'completed'];
  const status = safeString(req.body.status, 20) as BookingStatus;
  if (status && allowedStatuses.includes(status)) {
    booking.status = status;
  }
  if (typeof req.body.preferredDate === 'string' && req.body.preferredDate.trim()) {
    booking.preferredDate = safeString(req.body.preferredDate, 20);
  }
  if (typeof req.body.preferredTime === 'string' && req.body.preferredTime.trim()) {
    booking.preferredTime = safeString(req.body.preferredTime, 20);
  }
  if (typeof req.body.adminNote === 'string') {
    booking.adminNote = safeString(req.body.adminNote, 400);
  }
  booking.updatedAt = new Date().toISOString();

  if (booking.patientId) {
    pushNotification(db, {
      recipientType: 'patient',
      recipientId: booking.patientId,
      title: `Appointment ${booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}`,
      message: `Booking ${booking.reference} (${booking.preferredDate} at ${booking.preferredTime}) status updated to ${booking.status}.${booking.adminNote ? ' ' + booking.adminNote : ''}`,
    });
  }
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'BOOKING_UPDATED',
    entity: 'Booking',
    entityId: booking.id,
    details: `Booking ${booking.reference} set to ${booking.status}.`,
  });
  saveDatabase(db);
  res.json({ booking });
});

// Tests management
app.post('/api/staff/tests', requirePerm('tests:manage'), (req, res) => {
  const db = loadDatabase();
  const name = safeString(req.body.name, 140);
  const code = safeString(req.body.code, 30);
  const departmentId = safeString(req.body.departmentId, 60);
  const dept = db.services.find((s) => s.id === departmentId);
  if (!name || !code || !dept) {
    res.status(400).json({ error: 'Test name, code, and valid department are required.' });
    return;
  }
  const test = {
    id: generateId('tst'),
    code,
    name,
    departmentId: dept.id,
    category: safeString(req.body.category, 80) || dept.name,
    specimenType: safeString(req.body.specimenType, 80) || 'Serum',
    unit: safeString(req.body.unit, 40),
    referenceInterval: safeString(req.body.referenceInterval, 120),
    price: safeNumber(req.body.price, 0),
    description: safeString(req.body.description, 400),
    preparation: safeString(req.body.preparation, 250) || 'Standard collection protocol',
    turnaround: safeString(req.body.turnaround, 80) || 'Same day',
    active: req.body.active !== false,
  };
  db.tests.unshift(test);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'TEST_CREATED',
    entity: 'LabTest',
    entityId: test.id,
    details: `Added test ${test.code} (${test.name}).`,
  });
  saveDatabase(db);
  res.status(201).json({ test });
});

app.put('/api/staff/tests/:id', requirePerm('tests:manage'), (req, res) => {
  const db = loadDatabase();
  const test = db.tests.find((t) => t.id === req.params.id);
  if (!test) {
    res.status(404).json({ error: 'Investigation not found.' });
    return;
  }
  if (typeof req.body.name === 'string' && req.body.name.trim()) test.name = safeString(req.body.name, 140);
  if (typeof req.body.code === 'string' && req.body.code.trim()) test.code = safeString(req.body.code, 30);
  if (typeof req.body.category === 'string') test.category = safeString(req.body.category, 80);
  if (typeof req.body.specimenType === 'string') test.specimenType = safeString(req.body.specimenType, 80);
  if (typeof req.body.unit === 'string') test.unit = safeString(req.body.unit, 40);
  if (typeof req.body.referenceInterval === 'string') test.referenceInterval = safeString(req.body.referenceInterval, 120);
  if (req.body.price !== undefined) test.price = safeNumber(req.body.price, test.price);
  if (typeof req.body.description === 'string') test.description = safeString(req.body.description, 400);
  if (typeof req.body.preparation === 'string') test.preparation = safeString(req.body.preparation, 250);
  if (typeof req.body.turnaround === 'string') test.turnaround = safeString(req.body.turnaround, 80);
  if (typeof req.body.active === 'boolean') test.active = req.body.active;

  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'TEST_UPDATED',
    entity: 'LabTest',
    entityId: test.id,
    details: `Updated test ${test.code}.`,
  });
  saveDatabase(db);
  res.json({ test });
});

// Health package management
app.post('/api/staff/packages', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  const name = safeString(req.body.name, 140);
  if (!name) {
    res.status(400).json({ error: 'Package name is required.' });
    return;
  }
  const includedTests = Array.isArray(req.body.includedTests)
    ? req.body.includedTests.map((t: unknown) => safeString(t, 120)).filter(Boolean)
    : safeString(req.body.includedTestsText, 1000)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

  const pkg = {
    id: generateId('pkg'),
    name,
    category: safeString(req.body.category, 60) || 'Wellness',
    summary: safeString(req.body.summary, 400),
    price: safeNumber(req.body.price, 0),
    includedTests,
    preparation: safeString(req.body.preparation, 250) || 'Consult reception prior to visit.',
    turnaround: safeString(req.body.turnaround, 80) || 'Same day',
    featured: Boolean(req.body.featured),
    active: req.body.active !== false,
  };
  db.packages.unshift(pkg);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'PACKAGE_CREATED',
    entity: 'HealthPackage',
    entityId: pkg.id,
    details: `Created health package ${pkg.name}.`,
  });
  saveDatabase(db);
  res.status(201).json({ package: pkg });
});

app.put('/api/staff/packages/:id', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  const pkg = db.packages.find((p) => p.id === req.params.id);
  if (!pkg) {
    res.status(404).json({ error: 'Package not found.' });
    return;
  }
  if (typeof req.body.name === 'string' && req.body.name.trim()) pkg.name = safeString(req.body.name, 140);
  if (typeof req.body.category === 'string') pkg.category = safeString(req.body.category, 60);
  if (typeof req.body.summary === 'string') pkg.summary = safeString(req.body.summary, 400);
  if (req.body.price !== undefined) pkg.price = safeNumber(req.body.price, pkg.price);
  if (typeof req.body.preparation === 'string') pkg.preparation = safeString(req.body.preparation, 250);
  if (typeof req.body.turnaround === 'string') pkg.turnaround = safeString(req.body.turnaround, 80);
  if (Array.isArray(req.body.includedTests)) {
    pkg.includedTests = req.body.includedTests.map((t: unknown) => safeString(t, 120)).filter(Boolean);
  }
  if (typeof req.body.featured === 'boolean') pkg.featured = req.body.featured;
  if (typeof req.body.active === 'boolean') pkg.active = req.body.active;

  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'PACKAGE_UPDATED',
    entity: 'HealthPackage',
    entityId: pkg.id,
    details: `Updated health package ${pkg.name}.`,
  });
  saveDatabase(db);
  res.json({ package: pkg });
});

// Specimen & Laboratory Order management
app.post('/api/staff/orders', requirePerm('specimens:manage'), (req, res) => {
  const db = loadDatabase();
  const patientId = safeString(req.body.patientId, 60);
  const departmentId = safeString(req.body.departmentId, 60);
  const specimenType = safeString(req.body.specimenType, 100);
  const clinicalNotes = safeString(req.body.clinicalNotes, 600);
  const rawTestIds: unknown[] = Array.isArray(req.body.testIds) ? req.body.testIds : [];
  const testIds = rawTestIds.map((t) => safeString(t, 60)).filter(Boolean);

  const patient = db.patients.find((p) => p.id === patientId);
  const dept = db.services.find((s) => s.id === departmentId);
  if (!patient || !dept || testIds.length === 0) {
    res.status(400).json({ error: 'Select a patient, department, and at least one investigation.' });
    return;
  }

  const tests = db.tests.filter((t) => testIds.includes(t.id));
  const items: LabOrderResultItem[] = tests.map((t) => ({
    testId: t.id,
    testCode: t.code,
    testName: t.name,
    value: '',
    unit: t.unit,
    referenceInterval: t.referenceInterval,
    flag: 'pending',
    comment: '',
  }));

  const now = new Date().toISOString();
  const order: LabOrder = {
    id: generateId('ord'),
    orderNumber: generateReference('ORD'),
    specimenId: `SPC-${crypto.randomInt(1000, 9999)}`,
    patientId: patient.id,
    patientCode: patient.patientCode,
    patientName: patient.fullName,
    patientGender: patient.gender,
    patientDob: patient.dateOfBirth,
    departmentId: dept.id,
    departmentName: dept.name,
    specimenType: specimenType || tests[0]?.specimenType || 'Whole Blood',
    collectionDate: now,
    clinicalNotes,
    status: 'collected',
    items,
    overallComments: '',
    totalAmount: tests.reduce((s, t) => s + t.price, 0),
    amendments: [],
    isDemoRecord: false,
    createdAt: now,
    updatedAt: now,
  };
  db.orders.unshift(order);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'SPECIMEN_REGISTERED',
    entity: 'LabOrder',
    entityId: order.id,
    details: `Registered ${order.specimenId} (${order.orderNumber}) for ${patient.patientCode}.`,
  });
  saveDatabase(db);
  res.status(201).json({ order });
});

app.put('/api/staff/orders/:id/results', requirePerm('results:enter'), (req, res) => {
  const db = loadDatabase();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Laboratory order not found.' });
    return;
  }
  if (
    req.authUser!.role !== 'admin' &&
    req.authUser!.role !== 'supervisor' &&
    req.authUser!.departmentId !== 'all' &&
    order.departmentId !== req.authUser!.departmentId
  ) {
    res.status(403).json({ error: 'You do not have permission to edit orders outside your assigned department.' });
    return;
  }

  const amendmentReason = safeString(req.body.amendmentReason, 400);
  if ((order.status === 'approved' || order.status === 'released') && !amendmentReason) {
    res.status(400).json({ error: 'An amendment reason is required to modify an authorised report.' });
    return;
  }

  if (order.status === 'approved' || order.status === 'released') {
    if (!hasPermission(req.authUser!, 'results:approve')) {
      res.status(403).json({ error: 'Only supervisors or administrators can amend authorised reports.' });
      return;
    }
    const prevSummary = order.items.map((i) => `${i.testCode}: ${i.value || 'empty'} ${i.unit}`).join('; ');
    order.amendments.push({
      version: order.amendments.length + 1,
      editedBy: req.authUser!.fullName,
      editedByRole: req.authUser!.role,
      reason: amendmentReason,
      previousSummary: prevSummary,
      editedAt: new Date().toISOString(),
    });
  }

  if (Array.isArray(req.body.items)) {
    const validFlags = ['normal', 'low', 'high', 'abnormal', 'pending'];
    order.items = req.body.items.map((raw: Record<string, unknown>) => ({
      testId: safeString(raw.testId, 60),
      testCode: safeString(raw.testCode, 30),
      testName: safeString(raw.testName, 140),
      value: safeString(raw.value, 100),
      unit: safeString(raw.unit, 40),
      referenceInterval: safeString(raw.referenceInterval, 120),
      flag: validFlags.includes(String(raw.flag)) ? (raw.flag as LabOrderResultItem['flag']) : 'normal',
      comment: safeString(raw.comment, 300),
    }));
  }
  if (typeof req.body.overallComments === 'string') {
    order.overallComments = safeString(req.body.overallComments, 1000);
  }
  if (typeof req.body.status === 'string') {
    const allowed: OrderStatus[] = ['registered', 'collected', 'processing', 'pending_review'];
    if (allowed.includes(req.body.status as OrderStatus)) {
      order.status = req.body.status as OrderStatus;
    }
  } else {
    order.status = 'pending_review';
  }

  order.enteredBy = req.authUser!.fullName;
  order.enteredAt = new Date().toISOString();
  order.updatedAt = new Date().toISOString();

  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: amendmentReason ? 'RESULT_AMENDED' : 'RESULT_ENTERED',
    entity: 'LabOrder',
    entityId: order.id,
    details: amendmentReason
      ? `Amended ${order.orderNumber}. Reason: ${amendmentReason}`
      : `Saved results for ${order.orderNumber} (status: ${order.status}).`,
  });
  saveDatabase(db);
  res.json({ order });
});

app.post('/api/staff/orders/:id/authorise', requirePerm('results:approve'), (req, res) => {
  const db = loadDatabase();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Laboratory order not found.' });
    return;
  }
  const releaseNow = Boolean(req.body.release);
  if (releaseNow && !hasPermission(req.authUser!, 'results:release')) {
    res.status(403).json({ error: 'Missing permission to release reports.' });
    return;
  }

  const now = new Date().toISOString();
  order.authorisedBy = req.authUser!.fullName;
  order.authorisedDesignation = req.authUser!.designation || req.authUser!.role;
  order.authorisedAt = now;
  order.reportDate = now;
  order.status = releaseNow ? 'released' : 'approved';
  if (releaseNow) {
    order.releasedAt = now;
    pushNotification(db, {
      recipientType: 'patient',
      recipientId: order.patientId,
      title: 'Laboratory Report Released',
      message: `Your ${order.departmentName} report (${order.orderNumber}) has been authorised and is ready to view and download.`,
    });
  }
  order.updatedAt = now;

  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: releaseNow ? 'RESULT_RELEASED' : 'RESULT_AUTHORISED',
    entity: 'LabOrder',
    entityId: order.id,
    details: `${releaseNow ? 'Authorised and released' : 'Authorised'} ${order.orderNumber}.`,
  });
  saveDatabase(db);
  res.json({ order });
});

app.post('/api/staff/orders/:id/attachment', requirePerm('results:enter'), (req, res) => {
  const db = loadDatabase();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Laboratory order not found.' });
    return;
  }
  if (
    req.authUser!.role !== 'admin' &&
    req.authUser!.role !== 'supervisor' &&
    req.authUser!.departmentId !== 'all' &&
    order.departmentId !== req.authUser!.departmentId
  ) {
    res.status(403).json({ error: 'You do not have permission to attach files outside your assigned department.' });
    return;
  }
  try {
    const uploaded = saveUploadedBase64(String(req.body.dataUrl || ''), String(req.body.fileName || 'report.pdf'));
    order.attachmentUrl = uploaded.url;
    order.attachmentName = uploaded.name;
    order.updatedAt = new Date().toISOString();
    appendAudit(db, {
      actorId: req.authUser!.id,
      actorName: req.authUser!.fullName,
      actorRole: req.authUser!.role,
      action: 'REPORT_ATTACHMENT_UPLOADED',
      entity: 'LabOrder',
      entityId: order.id,
      details: `Uploaded attachment ${uploaded.name} for ${order.orderNumber}.`,
    });
    saveDatabase(db);
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// QC Records
app.post('/api/staff/qc', requirePerm('qc:manage'), (req, res) => {
  const db = loadDatabase();
  const dept = db.services.find((s) => s.id === safeString(req.body.departmentId, 60));
  const instrument = safeString(req.body.instrument, 120);
  const controlMaterial = safeString(req.body.controlMaterial, 120);
  if (!dept || !instrument || !controlMaterial) {
    res.status(400).json({ error: 'Department, instrument, and control material are required.' });
    return;
  }
  const allowedStatuses = ['in_control', 'warning', 'out_of_control'] as const;
  const status = allowedStatuses.includes(req.body.status) ? req.body.status : 'in_control';
  const qc = {
    id: generateId('qc'),
    departmentId: dept.id,
    departmentName: dept.name,
    instrument,
    controlMaterial,
    lotNumber: safeString(req.body.lotNumber, 60),
    expectedRange: safeString(req.body.expectedRange, 100),
    measuredValue: safeString(req.body.measuredValue, 100),
    status,
    notes: safeString(req.body.notes, 400),
    recordedBy: req.authUser!.fullName,
    recordedAt: new Date().toISOString(),
    isDemoRecord: false,
  };
  db.qcRecords.unshift(qc);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'QC_RECORDED',
    entity: 'QCRecord',
    entityId: qc.id,
    details: `Logged QC for ${qc.instrument} (${qc.status}).`,
  });
  saveDatabase(db);
  res.status(201).json({ qc });
});

// Staff Management (Admin only)
app.post('/api/staff/members', requirePerm('staff:manage'), (req, res) => {
  const db = loadDatabase();
  const fullName = safeString(req.body.fullName, 120);
  const userId = safeString(req.body.userId, 60);
  const email = safeString(req.body.email, 120).toLowerCase();
  const roleRaw = safeString(req.body.role, 30);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!fullName || !userId || !email || !isStaffRole(roleRaw) || password.length < 8) {
    res.status(400).json({ error: 'Name, user ID, valid email, role, and password (8+ chars) are required.' });
    return;
  }
  if (db.staff.some((s) => s.userId.toLowerCase() === userId.toLowerCase() || s.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'A staff member with that User ID or email already exists.' });
    return;
  }

  const permissions = Array.isArray(req.body.permissions) && req.body.permissions.length > 0
    ? (req.body.permissions as StaffPermission[])
    : [...DEFAULT_ROLE_PERMISSIONS[roleRaw]];

  const member = {
    id: generateId('stf'),
    userId,
    fullName,
    email,
    phone: safeString(req.body.phone, 40),
    role: roleRaw,
    designation: safeString(req.body.designation, 120) || roleRaw,
    departmentId: safeString(req.body.departmentId, 60) || 'all',
    permissions,
    active: true,
    isDemoRecord: false,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };
  db.staff.push(member);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'STAFF_CREATED',
    entity: 'Staff',
    entityId: member.id,
    details: `Registered ${member.userId} as ${member.role}.`,
  });
  saveDatabase(db);
  res.status(201).json({ member: sanitizeStaff(member) });
});

app.put('/api/staff/members/:id', requirePerm('staff:manage'), (req, res) => {
  const db = loadDatabase();
  const member = db.staff.find((s) => s.id === req.params.id);
  if (!member) {
    res.status(404).json({ error: 'Staff member not found.' });
    return;
  }
  if (typeof req.body.fullName === 'string' && req.body.fullName.trim()) member.fullName = safeString(req.body.fullName, 120);
  if (typeof req.body.designation === 'string') member.designation = safeString(req.body.designation, 120);
  if (typeof req.body.phone === 'string') member.phone = safeString(req.body.phone, 40);
  if (typeof req.body.departmentId === 'string') member.departmentId = safeString(req.body.departmentId, 60);
  if (isStaffRole(String(req.body.role))) member.role = req.body.role as StaffRole;
  if (Array.isArray(req.body.permissions)) member.permissions = req.body.permissions as StaffPermission[];
  if (typeof req.body.active === 'boolean' && member.id !== req.authUser!.id) member.active = req.body.active;

  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'STAFF_UPDATED',
    entity: 'Staff',
    entityId: member.id,
    details: `Updated staff profile ${member.userId}.`,
  });
  saveDatabase(db);
  res.json({ member: sanitizeStaff(member) });
});

// Website Management (Logo, Content, Images, Contact, News, Research)
app.put('/api/staff/settings', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  const body = req.body;

  if (typeof body.businessName === 'string' && body.businessName.trim()) db.settings.businessName = safeString(body.businessName, 140);
  if (typeof body.shortName === 'string' && body.shortName.trim()) db.settings.shortName = safeString(body.shortName, 80);
  if (typeof body.tagline === 'string') db.settings.tagline = safeString(body.tagline, 200);
  if (typeof body.currencySymbol === 'string' && body.currencySymbol.trim()) db.settings.currencySymbol = safeString(body.currencySymbol, 6);
  if (typeof body.heroHeadline === 'string' && body.heroHeadline.trim()) db.settings.heroHeadline = safeString(body.heroHeadline, 140);
  if (typeof body.heroSubtitle === 'string') db.settings.heroSubtitle = safeString(body.heroSubtitle, 600);
  if (typeof body.aboutTitle === 'string') db.settings.aboutTitle = safeString(body.aboutTitle, 160);
  if (typeof body.aboutSummary === 'string') db.settings.aboutSummary = safeString(body.aboutSummary, 600);
  if (typeof body.aboutFull === 'string') db.settings.aboutFull = safeString(body.aboutFull, 2500);
  if (body.logoUrl === null) db.settings.logoUrl = null;
  if (typeof body.logoUrl === 'string' && isSafeHttpUrl(body.logoUrl)) db.settings.logoUrl = body.logoUrl;
  if (typeof body.heroImage === 'string' && isSafeHttpUrl(body.heroImage)) db.settings.heroImage = body.heroImage;
  if (typeof body.aboutImage === 'string' && isSafeHttpUrl(body.aboutImage)) db.settings.aboutImage = body.aboutImage;

  if (body.contact && typeof body.contact === 'object') {
    const c = body.contact;
    if (typeof c.address === 'string') db.settings.contact.address = safeString(c.address, 250);
    if (typeof c.whatsapp === 'string') db.settings.contact.whatsapp = safeString(c.whatsapp, 40);
    if (typeof c.email === 'string') db.settings.contact.email = safeString(c.email, 120);
    if (typeof c.openingHours === 'string') db.settings.contact.openingHours = safeString(c.openingHours, 200);
    if (typeof c.mapQuery === 'string') db.settings.contact.mapQuery = safeString(c.mapQuery, 140);
    if (Array.isArray(c.phones)) {
      db.settings.contact.phones = c.phones.map((p: unknown) => safeString(p, 40)).filter(Boolean);
    }
    if (c.socialLinks && typeof c.socialLinks === 'object') {
      for (const k of ['facebook', 'instagram', 'linkedin', 'x'] as const) {
        const val = safeString(c.socialLinks[k], 250);
        if (isSafeHttpUrl(val)) db.settings.contact.socialLinks[k] = val;
      }
    }
  }

  db.settings.updatedAt = new Date().toISOString();
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'WEBSITE_UPDATED',
    entity: 'SiteSettings',
    entityId: 'settings',
    details: 'Updated website identity, content, or contact details.',
  });
  saveDatabase(db);
  res.json({ settings: db.settings });
});

app.post('/api/staff/upload', requirePerm('website:manage'), (req, res) => {
  try {
    const uploaded = saveUploadedBase64(String(req.body.dataUrl || ''), String(req.body.fileName || 'asset'));
    const db = loadDatabase();
    if (req.body.target === 'logo') {
      db.settings.logoUrl = uploaded.url;
      db.settings.updatedAt = new Date().toISOString();
      appendAudit(db, {
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'LOGO_REPLACED',
        entity: 'SiteSettings',
        entityId: 'logo',
        details: `Uploaded new laboratory logo (${uploaded.name}).`,
      });
      saveDatabase(db);
    } else if (req.body.target === 'heroImage') {
      db.settings.heroImage = uploaded.url;
      saveDatabase(db);
    } else if (req.body.target === 'aboutImage') {
      db.settings.aboutImage = uploaded.url;
      saveDatabase(db);
    }
    res.json({ ...uploaded, settings: db.settings });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post('/api/staff/articles', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  const title = safeString(req.body.title, 180);
  const content = safeString(req.body.content, 8000);
  if (!title || !content) {
    res.status(400).json({ error: 'Article title and body content are required.' });
    return;
  }
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
  const article = {
    id: generateId('art'),
    slug: `${slug}-${crypto.randomInt(10, 99)}`,
    title,
    category: req.body.category || 'Health Education',
    author: safeString(req.body.author, 100) || req.authUser!.fullName,
    summary: safeString(req.body.summary, 400) || content.slice(0, 180),
    content,
    imageUrl: isSafeHttpUrl(safeString(req.body.imageUrl, 300)) && req.body.imageUrl
      ? safeString(req.body.imageUrl, 300)
      : '/src/assets/images/about_lab_team_1798129661794.jpg',
    publishedAt: new Date().toISOString().slice(0, 10),
    readTime: `${Math.max(2, Math.ceil(content.split(/\s+/).length / 180))} min read`,
    status: req.body.status === 'draft' ? ('draft' as const) : ('published' as const),
    isDemoRecord: false,
  };
  db.articles.unshift(article);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'ARTICLE_PUBLISHED',
    entity: 'Article',
    entityId: article.id,
    details: `Created article "${article.title}".`,
  });
  saveDatabase(db);
  res.status(201).json({ article });
});

app.delete('/api/staff/articles/:id', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  db.articles = db.articles.filter((a) => a.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

app.post('/api/staff/research', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  const title = safeString(req.body.title, 220);
  const abstract = safeString(req.body.abstract, 3000);
  const authors = safeString(req.body.authors, 200);
  if (!title || !abstract || !authors) {
    res.status(400).json({ error: 'Title, authors, and abstract are required.' });
    return;
  }
  let documentUrl: string | null = null;
  let documentName: string | null = null;
  if (req.body.documentDataUrl) {
    try {
      const up = saveUploadedBase64(String(req.body.documentDataUrl), String(req.body.documentName || 'paper.pdf'));
      documentUrl = up.url;
      documentName = up.name;
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }
  }
  const item = {
    id: generateId('res'),
    title,
    authors,
    category: req.body.category || 'Publication',
    abstract,
    publicationDate: safeString(req.body.publicationDate, 20) || new Date().toISOString().slice(0, 10),
    source: safeString(req.body.source, 160) || 'Rabtech Diagnostics and Research Centre',
    documentUrl,
    documentName,
    status: req.body.status === 'draft' ? ('draft' as const) : ('published' as const),
    isDemoRecord: false,
  };
  db.research.unshift(item);
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'RESEARCH_PUBLISHED',
    entity: 'Research',
    entityId: item.id,
    details: `Published research entry "${item.title}".`,
  });
  saveDatabase(db);
  res.status(201).json({ item });
});

app.delete('/api/staff/research/:id', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  db.research = db.research.filter((r) => r.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

app.patch('/api/staff/messages/:id', requirePerm('website:manage'), (req, res) => {
  const db = loadDatabase();
  const msg = db.messages.find((m) => m.id === req.params.id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  if (['new', 'read', 'resolved'].includes(req.body.status)) {
    msg.status = req.body.status;
  }
  saveDatabase(db);
  res.json({ message: msg });
});

app.post('/api/staff/notifications/read-all', requireStaff, (_req, res) => {
  const db = loadDatabase();
  for (const n of db.notifications) {
    if (n.recipientType === 'admin' || n.recipientType === 'staff') {
      n.read = true;
    }
  }
  saveDatabase(db);
  res.json({ ok: true });
});

// Safe Database Backup Export (Admin only, strips password hashes)
app.get('/api/staff/backup', requirePerm('audit:view'), (req, res) => {
  if (req.authUser!.role !== 'admin') {
    res.status(403).json({ error: 'Only administrators can export system backups.' });
    return;
  }
  const db = loadDatabase();
  const exportData = {
    exportedAt: new Date().toISOString(),
    exportedBy: req.authUser!.userId,
    settings: db.settings,
    services: db.services,
    tests: db.tests,
    packages: db.packages,
    patients: db.patients.map(sanitizePatient),
    staff: db.staff.map(sanitizeStaff),
    bookings: db.bookings,
    orders: db.orders,
    qcRecords: db.qcRecords,
    research: db.research,
    articles: db.articles,
    messages: db.messages,
    auditLogs: db.auditLogs,
  };
  appendAudit(db, {
    actorId: req.authUser!.id,
    actorName: req.authUser!.fullName,
    actorRole: req.authUser!.role,
    action: 'BACKUP_EXPORTED',
    entity: 'System',
    entityId: 'backup',
    details: 'Administrator downloaded redacted JSON database backup.',
  });
  saveDatabase(db);
  res.setHeader('Content-Disposition', `attachment; filename="rabtech-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(exportData);
});

// Safe Source Code ZIP Export (Admin only, excludes secrets, runtime data, node_modules, and dist)
const EXPORT_EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', 'data', '.cache', '.vite']);
const EXPORT_EXCLUDED_FILES = new Set(['.env', '.env.local', '.env.development', '.env.production', '.env.test']);

function addDirectoryToZip(zip: JSZip, rootDir: string, currentDir: string): void {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (EXPORT_EXCLUDED_DIRS.has(entry.name)) continue;
      const nextDir = path.resolve(currentDir, entry.name);
      if (!nextDir.startsWith(rootDir + path.sep)) continue;
      addDirectoryToZip(zip, rootDir, nextDir);
    } else if (entry.isFile()) {
      if (EXPORT_EXCLUDED_FILES.has(entry.name) || entry.name.endsWith('.zip') || entry.name.endsWith('.log')) {
        continue;
      }
      const fullPath = path.resolve(currentDir, entry.name);
      if (!fullPath.startsWith(rootDir + path.sep)) continue;
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      zip.file(relPath, fs.readFileSync(fullPath));
    }
  }
}

app.get('/api/staff/export-source', requirePerm('audit:view'), async (req, res) => {
  if (req.authUser!.role !== 'admin') {
    res.status(403).json({ error: 'Only administrators can download the source code archive.' });
    return;
  }
  try {
    const rootDir = path.resolve(process.cwd());
    const zip = new JSZip();
    addDirectoryToZip(zip, rootDir, rootDir);
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });

    const db = loadDatabase();
    appendAudit(db, {
      actorId: req.authUser!.id,
      actorName: req.authUser!.fullName,
      actorRole: req.authUser!.role,
      action: 'SOURCE_ZIP_EXPORTED',
      entity: 'System',
      entityId: 'source-zip',
      details: 'Administrator downloaded full project source code ZIP archive.',
    });
    saveDatabase(db);

    const filename = `rabtech-diagnostics-source-${new Date().toISOString().slice(0, 10)}.zip`;
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message || 'Failed to generate ZIP archive.' });
  }
});

// ---------- Vite / Static Frontend Serving ----------

async function startServer(): Promise<void> {
  loadDatabase();

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rabtech Diagnostics server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
