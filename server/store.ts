import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createInitialDatabase, type DatabaseSchema } from './seedData.ts';
import type { AuditLog, NotificationItem } from '../src/types/models.ts';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'rabtech-db.json');

let dbCache: DatabaseSchema | null = null;

function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseSchema {
  if (dbCache) return dbCache;
  ensureDirectories();

  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      dbCache = parsed;
      return dbCache;
    } catch {
      // Back up corrupt file and reinitialise safely
      const backupPath = `${DB_PATH}.corrupt-${Date.now()}`;
      try {
        fs.copyFileSync(DB_PATH, backupPath);
      } catch {
        // Ignore backup errors
      }
    }
  }

  dbCache = createInitialDatabase();
  saveDatabase(dbCache);
  return dbCache;
}

export function saveDatabase(db: DatabaseSchema): void {
  ensureDirectories();
  const tempPath = `${DB_PATH}.tmp-${crypto.randomBytes(4).toString('hex')}`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
  dbCache = db;
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

export function generateReference(prefix: string): string {
  const year = new Date().getFullYear();
  const num = crypto.randomInt(1000, 9999);
  return `${prefix}-${year}-${num}`;
}

export function appendAudit(
  db: DatabaseSchema,
  entry: Omit<AuditLog, 'id' | 'createdAt'>
): void {
  db.auditLogs.unshift({
    id: generateId('aud'),
    ...entry,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
}

export function pushNotification(
  db: DatabaseSchema,
  note: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>
): void {
  db.notifications.unshift({
    id: generateId('not'),
    ...note,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 300) {
    db.notifications = db.notifications.slice(0, 300);
  }
}

export function sanitizePatient<T extends { passwordHash?: string }>(patient: T): Omit<T, 'passwordHash'> {
  const { passwordHash: _omit, ...rest } = patient;
  return rest;
}

export function sanitizeStaff<T extends { passwordHash?: string }>(staff: T): Omit<T, 'passwordHash'> {
  const { passwordHash: _omit, ...rest } = staff;
  return rest;
}
