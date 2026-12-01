import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { db, sanitizeUser, type DbUser, type SafeUser } from './db.ts';

const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const IMAGE_SIGN_KEY = crypto
  .createHmac('sha256', JWT_SECRET)
  .update('ecosort-image-signing-key')
  .digest('hex');

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signJwt(user: SafeUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

export function verifyJwt(token: string): { sub: number; email: string; role: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as unknown as {
      sub: number;
      email: string;
      role: string;
    };
    if (typeof payload?.sub !== 'number') return null;
    return payload;
  } catch {
    return null;
  }
}

export function signImageUrl(filename: string, viewerUserId: number): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 6; // 6 hours
  const payload = `${filename}:${viewerUserId}:${exp}`;
  const sig = crypto.createHmac('sha256', IMAGE_SIGN_KEY).update(payload).digest('hex');
  return `/api/uploads/${encodeURIComponent(filename)}?uid=${viewerUserId}&exp=${exp}&sig=${sig}`;
}

export function verifyImageSignature(
  filename: string,
  uidParam: string,
  expParam: string,
  sigParam: string
): { valid: boolean; viewerUserId: number | null } {
  const viewerUserId = Number(uidParam);
  const exp = Number(expParam);
  if (!Number.isInteger(viewerUserId) || !Number.isInteger(exp)) {
    return { valid: false, viewerUserId: null };
  }
  if (Math.floor(Date.now() / 1000) > exp) {
    return { valid: false, viewerUserId: null };
  }
  const payload = `${filename}:${viewerUserId}:${exp}`;
  const expectedSig = crypto.createHmac('sha256', IMAGE_SIGN_KEY).update(payload).digest('hex');
  const providedBuf = Buffer.from(sigParam, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return { valid: false, viewerUserId: null };
  }
  const valid = crypto.timingSafeEqual(providedBuf, expectedBuf);
  return { valid, viewerUserId: valid ? viewerUserId : null };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const decoded = verifyJwt(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
    return;
  }

  const user = db
    .prepare('SELECT id, name, email, hashed_password, role, created_at FROM users WHERE id = ?')
    .get(decoded.sub) as DbUser | undefined;

  if (!user) {
    res.status(401).json({ error: 'Account no longer exists.' });
    return;
  }

  req.user = sanitizeUser(user);
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required to access this resource.' });
    return;
  }
  next();
}
