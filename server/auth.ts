import crypto from 'node:crypto';
import type { AuthUser, StaffPermission, StaffRole } from '../src/types/models.ts';

export const DEFAULT_ROLE_PERMISSIONS: Record<StaffRole, StaffPermission[]> = {
  admin: [
    'patients:read',
    'patients:write',
    'tests:manage',
    'bookings:manage',
    'specimens:manage',
    'results:enter',
    'results:approve',
    'results:release',
    'qc:manage',
    'staff:manage',
    'website:manage',
    'analytics:view',
    'audit:view',
  ],
  supervisor: [
    'patients:read',
    'patients:write',
    'bookings:manage',
    'specimens:manage',
    'results:enter',
    'results:approve',
    'results:release',
    'qc:manage',
    'analytics:view',
    'audit:view',
  ],
  scientist: [
    'patients:read',
    'specimens:manage',
    'results:enter',
    'qc:manage',
  ],
  technician: [
    'patients:read',
    'specimens:manage',
    'results:enter',
  ],
  receptionist: [
    'patients:read',
    'patients:write',
    'bookings:manage',
  ],
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

interface SessionEntry {
  user: AuthUser;
  expiresAt: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map<string, SessionEntry>();

export function createSession(user: AuthUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    user,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

export function getSession(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return entry.user;
}

export function updateSessionUser(user: AuthUser): void {
  for (const [token, entry] of sessions.entries()) {
    if (entry.user.id === user.id && entry.user.role === user.role) {
      sessions.set(token, { user, expiresAt: entry.expiresAt });
    }
  }
}

export function revokeSession(token: string | undefined): void {
  if (!token) return;
  sessions.delete(token);
}

export function hasPermission(user: AuthUser | null, permission: StaffPermission): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return user.permissions.includes(permission);
}

export function isStaffRole(role: string): role is StaffRole {
  return ['admin', 'supervisor', 'scientist', 'technician', 'receptionist'].includes(role);
}
