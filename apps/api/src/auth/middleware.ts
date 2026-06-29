import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { Request, Response, NextFunction } from 'express';
import { select } from '../db';

const JWT_SECRET = process.env.JWT_SECRET || 'flowforge-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

export interface AuthUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(user: AuthUser): string {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): AuthUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthUser;
  } catch {
    return null;
  }
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.slice(7);
  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  req.user = user;
  next();
}

export function getUserPermissions(userId: string): string[] {
  const perms = select(
    'permissions',
    'id IN (SELECT rp.permission_id FROM role_permissions rp INNER JOIN user_roles ur ON rp.role_id = ur.role_id WHERE ur.user_id = ?)',
    [userId]
  );
  return perms.map((p: any) => `${p.resource}:${p.action}`);
}

export function getUserRoles(userId: string): string[] {
  const roles = select('roles', 'id IN (SELECT role_id FROM user_roles WHERE user_id = ?)', [userId]);
  return roles.map((r: any) => r.name);
}

export function requirePermission(resource: string, action: string) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const userRoles = getUserRoles(req.user.id);

    // Admin has all permissions
    if (userRoles.includes('admin')) {
      return next();
    }

    const permissions = getUserPermissions(req.user.id);
    const required = `${resource}:${action}`;

    if (!permissions.includes(required)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required,
        current: permissions
      });
    }

    next();
  };
}
