import { Router, Request, Response } from 'express';
import { selectOne, insert, sqlite } from '../db';
import { hashPassword, verifyPassword, generateToken, verifyToken } from '../auth/middleware';
import crypto from 'crypto';

const router = Router();

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const existing = selectOne('users', 'email = ?', [email]);
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    const passwordHash = await hashPassword(password);
    const id = crypto.randomUUID();
    insert('users', { id, email, password_hash: passwordHash, first_name: firstName || null, last_name: lastName || null });
    // Auto-assign editor role
    sqlite.prepare('INSERT OR IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)').run(id, 'role-editor');
    const token = generateToken({ id, email });
    res.json({ user: { id, email, firstName, lastName }, token });
  } catch (err: any) {
    console.error('Register error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = selectOne('users', 'email = ?', [email]);
    if (!user || !await verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = generateToken({ id: user.id, email: user.email });
    res.json({ user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name }, token });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Not authenticated' });
    const payload = verifyToken(authHeader.slice(7));
    if (!payload) return res.status(401).json({ error: 'Invalid token' });
    const user = selectOne('users', 'id = ?', [payload.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export const authRoutes = router;
