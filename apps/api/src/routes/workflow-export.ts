import { Router, Request, Response } from 'express';
import { select, selectOne, insert, update } from '../db';
import { verifyToken } from '../auth/middleware';
import crypto from 'crypto';

const router = Router();

function getUser(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return null;
  return verifyToken(authHeader.slice(7));
}

router.get('/:id/export', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const wf = selectOne('workflows', 'id = ?', [req.params.id]);
  if (!wf) return res.status(404).json({ error: 'Workflow not found' });

  const exportData = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    workflow: {
      name: wf.name,
      description: wf.description,
      status: wf.status,
      nodes: JSON.parse(wf.nodes || '[]'),
      connections: JSON.parse(wf.connections || '[]'),
      settings: JSON.parse(wf.settings || '{}'),
      tags: JSON.parse(wf.tags || '[]')
    }
  };

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="${wf.name.replace(/[^a-zA-Z0-9]/g, '_')}.json"`);
  res.json(exportData);
});

router.get('/export-all', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  const workflows = select('workflows', 'created_by = ?', [user.id]);
  const exportData = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    count: workflows.length,
    workflows: workflows.map(wf => ({
      name: wf.name,
      description: wf.description,
      status: wf.status,
      nodes: JSON.parse(wf.nodes || '[]'),
      connections: JSON.parse(wf.connections || '[]'),
      settings: JSON.parse(wf.settings || '{}'),
      tags: JSON.parse(wf.tags || '[]')
    }))
  };

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="flowforge_workflows.json"');
  res.json(exportData);
});

router.post('/import', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  try {
    const { data, overwrite } = req.body;
    if (!data) return res.status(400).json({ error: 'JSON data required' });

    let workflowData;
    if (data.workflow) {
      workflowData = data.workflow;
    } else if (data.name) {
      workflowData = data;
    } else {
      return res.status(400).json({ error: 'Invalid workflow JSON format' });
    }

    const existing = select('workflows', 'name = ? AND created_by = ?', [workflowData.name, user.id]);
    if (existing.length > 0 && overwrite) {
      update('workflows', {
        description: workflowData.description,
        nodes: workflowData.nodes || [],
        connections: workflowData.connections || [],
        settings: workflowData.settings || {},
        tags: workflowData.tags || [],
        status: workflowData.status || 'draft',
        updated_at: new Date().toISOString()
      }, 'id = ?', [existing[0].id]);
      return res.json({ success: true, id: existing[0].id, action: 'updated' });
    }

    const wf = insert('workflows', {
      name: workflowData.name || 'Imported Workflow',
      description: workflowData.description || '',
      nodes: workflowData.nodes || [],
      connections: workflowData.connections || [],
      settings: workflowData.settings || {},
      tags: workflowData.tags || ['imported'],
      status: 'draft',
      created_by: user.id
    });

    res.json({ success: true, id: wf.id, action: 'created' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/import-file', (req: Request, res: Response) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });

  try {
    const { base64, filename } = req.body;
    if (!base64) return res.status(400).json({ error: 'Base64 file content required' });

    const content = Buffer.from(base64, 'base64').toString('utf-8');
    const data = JSON.parse(content);

    let workflows = [];
    if (data.workflows && Array.isArray(data.workflows)) {
      workflows = data.workflows;
    } else if (data.workflow || data.name) {
      workflows = [data.workflow || data];
    } else {
      return res.status(400).json({ error: 'Invalid JSON format' });
    }

    const results = [];
    for (const wf of workflows) {
      const existing = select('workflows', 'name = ? AND created_by = ?', [wf.name, user.id]);
      if (existing.length > 0) {
        results.push({ name: wf.name, action: 'skipped', reason: 'already exists' });
        continue;
      }
      const created = insert('workflows', {
        name: wf.name || 'Imported Workflow',
        description: wf.description || '',
        nodes: wf.nodes || [],
        connections: wf.connections || [],
        settings: wf.settings || {},
        tags: wf.tags || ['imported'],
        status: 'draft',
        created_by: user.id
      });
      results.push({ name: wf.name, action: 'created', id: created.id });
    }

    res.json({ success: true, count: results.length, results });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export const workflowExportRoutes = router;
