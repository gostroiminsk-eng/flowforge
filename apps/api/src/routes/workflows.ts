import { Router, Request, Response } from 'express';
import { select, selectOne, insert, update, remove } from '../db';
import { engine } from '../engine';
import { verifyToken, getUserRoles } from '../auth/middleware';

const router = Router();

function getUser(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return null;
  return verifyToken(authHeader.slice(7));
}

function parseJson(str: string | null, fallback: any = []): any {
  if (!str) return fallback;
  try { return JSON.parse(str); } catch { return fallback; }
}

function hasPermission(userId: string, resource: string, action: string): boolean {
  const roles = getUserRoles(userId);
  if (roles.includes('admin')) return true;
  const { getUserPermissions } = require('../auth/middleware');
  const perms = getUserPermissions(userId);
  return perms.includes(`${resource}:${action}`);
}

router.get('/', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  if (!hasPermission(user.id, 'workflow', 'read')) return res.status(403).json({ error: 'Insufficient permissions' });

  const data = select('workflows', 'created_by = ?', [user.id]);
  res.json({ data: data.map(w => ({ ...w, nodes: parseJson(w.nodes), connections: parseJson(w.connections), tags: parseJson(w.tags), settings: parseJson(w.settings, {}) })), total: data.length });
});

router.get('/:id', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  if (!hasPermission(user.id, 'workflow', 'read')) return res.status(403).json({ error: 'Insufficient permissions' });

  const wf = selectOne('workflows', 'id = ?', [req.params.id]);
  if (!wf) return res.status(404).json({ error: 'Not found' });
  res.json({ ...wf, nodes: parseJson(wf.nodes), connections: parseJson(wf.connections), tags: parseJson(wf.tags), settings: parseJson(wf.settings, {}) });
});

router.post('/', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  if (!hasPermission(user.id, 'workflow', 'create')) return res.status(403).json({ error: 'Insufficient permissions' });

  const { name, description, nodes, connections, tags } = req.body;
  const wf = insert('workflows', { name: name || 'New Workflow', description: description || null, nodes: nodes || [], connections: connections || [], tags: tags || [], created_by: user.id });
  res.json({ ...wf, nodes: parseJson(wf.nodes), connections: parseJson(wf.connections), tags: parseJson(wf.tags) });
});

router.put('/:id', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  if (!hasPermission(user.id, 'workflow', 'update')) return res.status(403).json({ error: 'Insufficient permissions' });

  const { name, description, nodes, connections, status, tags, settings } = req.body;
  const updates: any = { updated_at: new Date().toISOString() };
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (nodes !== undefined) updates.nodes = nodes;
  if (connections !== undefined) updates.connections = connections;
  if (status !== undefined) updates.status = status;
  if (tags !== undefined) updates.tags = tags;
  if (settings !== undefined) updates.settings = settings;
  update('workflows', updates, 'id = ?', [req.params.id]);
  const wf = selectOne('workflows', 'id = ?', [req.params.id]);
  res.json({ ...wf, nodes: parseJson(wf.nodes), connections: parseJson(wf.connections), tags: parseJson(wf.tags), settings: parseJson(wf.settings, {}) });
});

router.delete('/:id', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  if (!hasPermission(user.id, 'workflow', 'delete')) return res.status(403).json({ error: 'Insufficient permissions' });

  remove('workflows', 'id = ?', [req.params.id]);
  res.json({ success: true });
});

router.post('/:id/run', async (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  if (!hasPermission(user.id, 'workflow', 'execute')) return res.status(403).json({ error: 'Insufficient permissions' });

  const wf = selectOne('workflows', 'id = ?', [req.params.id]);
  if (!wf) return res.status(404).json({ error: 'Workflow not found' });
  try {
    const workflowData = { ...wf, nodes: parseJson(wf.nodes), connections: parseJson(wf.connections) };
    const executionId = await engine.execute(workflowData, req.body.data || { source: 'manual' }, user.id);
    res.json({ executionId });
  } catch (err: any) {
    console.error('Execution error:', err);
    res.status(500).json({ error: err.message });
  }
});

export const workflowRoutes = router;
