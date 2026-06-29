import { Router, Request, Response } from 'express';
import { select, selectOne, insert } from '../db';
import { engine } from '../engine';
import crypto from 'crypto';

const router = Router();

// POST /api/webhooks/:workflowId - External trigger for a workflow
router.post('/:workflowId', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;
    const workflow = selectOne('workflows', 'id = ?', [workflowId]);

    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }

    if (workflow.status !== 'active') {
      return res.status(400).json({ error: 'Workflow is not active. Activate it first.' });
    }

    const nodes = JSON.parse(workflow.nodes || '[]');
    const connections = JSON.parse(workflow.connections || '[]');

    // Check if workflow has a webhook trigger node
    const hasWebhookTrigger = nodes.some((n: any) =>
      n.data?.nodeType === 'trigger-webhook' || n.type === 'webhook'
    );

    if (!hasWebhookTrigger) {
      return res.status(400).json({ error: 'Workflow has no webhook trigger node' });
    }

    const triggerData = {
      source: 'webhook',
      method: req.method,
      headers: req.headers,
      query: req.query,
      body: req.body,
      timestamp: new Date().toISOString(),
      webhookId: crypto.randomUUID()
    };

    const executionId = await engine.execute(
      { id: workflow.id, nodes, connections },
      triggerData,
      'webhook-system'
    );

    res.json({ executionId, status: 'started' });
  } catch (err: any) {
    console.error('Webhook error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/webhooks/:workflowId - Check webhook status / info
router.get('/:workflowId', (req: Request, res: Response) => {
  const { workflowId } = req.params;
  const workflow = selectOne('workflows', 'id = ?', [workflowId]);

  if (!workflow) {
    return res.status(404).json({ error: 'Workflow not found' });
  }

  const nodes = JSON.parse(workflow.nodes || '[]');
  const hasWebhookTrigger = nodes.some((n: any) =>
    n.data?.nodeType === 'trigger-webhook' || n.type === 'webhook'
  );

  res.json({
    workflowId,
    name: workflow.name,
    status: workflow.status,
    hasWebhookTrigger,
    webhookUrl: `${req.protocol}://${req.get('host')}/api/webhooks/${workflowId}`,
    instructions: hasWebhookTrigger
      ? 'POST to the webhookUrl with any JSON payload to trigger this workflow'
      : 'Add a Webhook trigger node to this workflow first'
  });
});

export const webhookRoutes = router;
