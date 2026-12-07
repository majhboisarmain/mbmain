import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// 1. Minimum 32-character JWT secret from environment variables (fail closed at runtime in production)
function getJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET;
  if (!envSecret && process.env.NODE_ENV === 'production') {
    throw new Error('getJwtSecret() environment variable must be configured.');
  }
  return envSecret || 'dev_local_only_jwt_secret_key_change_in_prod_32c';
}
const BCRYPT_COST_FACTOR = 12;

// In-memory account lockout tracker (IP / User ID based)
interface LockoutEntry {
  failedAttempts: number;
  lockedUntil: number | null;
}

const lockoutTracker = new Map<string, LockoutEntry>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Hashes a raw password using bcrypt with a minimum cost factor of 12
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST_FACTOR);
}

/**
 * Verifies a raw password against a bcrypt hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Signs a JWT payload with a 30-minute expiration
 */
export function signJwtToken(payload: object, expiresInMinutes = 30): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: `${expiresInMinutes}m`,
  });
}

/**
 * Verifies and decodes a JWT token
 */
export function verifyJwtToken<T = any>(token: string): T | null {
  try {
    return jwt.verify(token, getJwtSecret()) as T;
  } catch (error) {
    return null;
  }
}

/**
 * Checks if an account / IP is currently locked out due to repeated failed attempts
 */
export function isAccountLocked(identifier: string): { locked: boolean; remainingMinutes?: number } {
  const entry = lockoutTracker.get(identifier);
  if (!entry || !entry.lockedUntil) {
    return { locked: false };
  }

  const now = Date.now();
  if (now > entry.lockedUntil) {
    // Lockout expired -> reset
    lockoutTracker.delete(identifier);
    return { locked: false };
  }

  const remainingMinutes = Math.ceil((entry.lockedUntil - now) / 60000);
  return { locked: true, remainingMinutes };
}

/**
 * Records a failed authentication attempt and locks the account if 5 failed attempts occur
 */
export function recordFailedAttempt(identifier: string): { locked: boolean; remainingAttempts: number } {
  const now = Date.now();
  const entry = lockoutTracker.get(identifier) || { failedAttempts: 0, lockedUntil: null };

  entry.failedAttempts += 1;

  if (entry.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_DURATION_MS;
    lockoutTracker.set(identifier, entry);
    return { locked: true, remainingAttempts: 0 };
  }

  lockoutTracker.set(identifier, entry);
  return { locked: false, remainingAttempts: MAX_FAILED_ATTEMPTS - entry.failedAttempts };
}

/**
 * Resets failed attempts after a successful login
 */
export function resetFailedAttempts(identifier: string): void {
  lockoutTracker.delete(identifier);
}

/**
 * Cookie configuration helper for httpOnly refresh tokens
 */
export const HTTP_ONLY_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60, // 7 days
};

function readCookieFromRequest(request: any, cookieName: string): string | undefined {
  if (request?.cookies && typeof request.cookies.get === 'function') {
    return request.cookies.get(cookieName)?.value;
  }
  if (request?.headers) {
    const cookieHeader = typeof request.headers.get === 'function' ? request.headers.get('cookie') || '' : '';
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`));
    if (match) return decodeURIComponent(match[1]);
  }
  return undefined;
}

/**
 * Checks if the incoming request has a valid Admin JWT token in cookies
 */
export function isAdminRequest(request: any): boolean {
  try {
    const token = readCookieFromRequest(request, 'majh_admin_token');
    if (!token) return false;
    const payload = verifyJwtToken<{ role?: string }>(token);
    return payload?.role === 'Admin';
  } catch {
    return false;
  }
}

/**
 * Extracts and verifies the authenticated 10-digit user phone from signed HttpOnly cookie.
 */
export function getVerifiedUserPhone(request: any): string | null {
  try {
    const userToken = readCookieFromRequest(request, 'majh_user_token');
    if (userToken) {
      const payload = verifyJwtToken<{ phone?: string; role?: string }>(userToken);
      const clean = (payload?.phone || '').replace(/\D/g, '').slice(-10);
      if (clean.length === 10) return clean;
    }
    const adminToken = readCookieFromRequest(request, 'majh_admin_token');
    if (adminToken) {
      const adminPayload = verifyJwtToken<{ phone?: string; role?: string }>(adminToken);
      if (adminPayload?.role === 'Admin') {
        const clean = (adminPayload.phone || '').replace(/\D/g, '').slice(-10);
        if (clean.length === 10) return clean;
      }
    }
    return null;
  } catch {
    return null;
  }
}
