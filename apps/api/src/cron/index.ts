import { select } from '../db';
import { engine } from '../engine';

interface CronJob {
  workflowId: string;
  cron: string;
  interval: NodeJS.Timeout | null;
  lastRun: Date | null;
}

const cronJobs = new Map<string, CronJob>();

function parseCronToMs(cron: string): number | null {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return null;

  const [minute, hour] = parts;

  // Simple cron parsing for common patterns
  if (cron === '* * * * *') return 60 * 1000;           // Every minute
  if (cron === '*/5 * * * *') return 5 * 60 * 1000;    // Every 5 minutes
  if (cron === '*/15 * * * *') return 15 * 60 * 1000;  // Every 15 minutes
  if (cron === '*/30 * * * *') return 30 * 60 * 1000;  // Every 30 minutes
  if (cron === '0 * * * *') return 60 * 60 * 1000;     // Every hour
  if (cron === '0 0 * * *') return 24 * 60 * 60 * 1000; // Every day at midnight

  // Parse minute interval (e.g., "*/N * * * *")
  if (minute.startsWith('*/')) {
    const mins = parseInt(minute.slice(2));
    if (!isNaN(mins) && mins > 0) return mins * 60 * 1000;
  }

  // Parse hour interval (e.g., "0 */N * * *")
  if (hour.startsWith('*/')) {
    const hours = parseInt(hour.slice(2));
    if (!isNaN(hours) && hours > 0) return hours * 60 * 60 * 1000;
  }

  // Default: every hour
  return 60 * 60 * 1000;
}

export function startCronScheduler() {
  console.log('[Cron] Starting cron scheduler...');

  // Scan for active workflows every 30 seconds
  setInterval(() => {
    try {
      const activeWorkflows = select('workflows', 'status = ?', ['active']);

      for (const wf of activeWorkflows) {
        const nodes = JSON.parse(wf.nodes || '[]');
        const cronNode = nodes.find((n: any) => n.data?.nodeType === 'trigger-cron');

        if (!cronNode) continue;

        const cronExpr = cronNode.data?.parameters?.cron || '* * * * *';
        const workflowId = wf.id;

        if (cronJobs.has(workflowId)) {
          // Update cron if changed
          const job = cronJobs.get(workflowId)!;
          if (job.cron !== cronExpr) {
            if (job.interval) clearInterval(job.interval);
            const ms = parseCronToMs(cronExpr);
            if (ms) {
              job.cron = cronExpr;
              job.interval = setInterval(() => executeCronWorkflow(workflowId), ms);
              console.log(`[Cron] Updated schedule for workflow ${workflowId}: ${cronExpr}`);
            }
          }
        } else {
          // New cron job
          const ms = parseCronToMs(cronExpr);
          if (ms) {
            const job: CronJob = {
              workflowId,
              cron: cronExpr,
              interval: setInterval(() => executeCronWorkflow(workflowId), ms),
              lastRun: null
            };
            cronJobs.set(workflowId, job);
            console.log(`[Cron] Scheduled workflow ${workflowId}: ${cronExpr} (${ms}ms)`);
          }
        }
      }

      // Stop jobs for inactive workflows
      for (const [id, job] of cronJobs) {
        if (!activeWorkflows.find((wf: any) => wf.id === id)) {
          if (job.interval) clearInterval(job.interval);
          cronJobs.delete(id);
          console.log(`[Cron] Stopped schedule for workflow ${id}`);
        }
      }
    } catch (err: any) {
      console.error('[Cron] Scan error:', err.message);
    }
  }, 30000);
}

async function executeCronWorkflow(workflowId: string) {
  try {
    const wf = select('workflows', 'id = ? AND status = ?', [workflowId, 'active'])[0];
    if (!wf) return;

    const nodes = JSON.parse(wf.nodes || '[]');
    const connections = JSON.parse(wf.connections || '[]');

    const triggerData = {
      source: 'cron',
      triggeredAt: new Date().toISOString()
    };

    console.log(`[Cron] Executing workflow ${workflowId}: ${wf.name}`);
    await engine.execute({ id: wf.id, nodes, connections }, triggerData, 'cron-system');

    const job = cronJobs.get(workflowId);
    if (job) job.lastRun = new Date();
  } catch (err: any) {
    console.error(`[Cron] Execution failed for workflow ${workflowId}:`, err.message);
  }
}

export function stopCronScheduler() {
  for (const [, job] of cronJobs) {
    if (job.interval) clearInterval(job.interval);
  }
  cronJobs.clear();
  console.log('[Cron] Scheduler stopped');
}

export function getCronJobs() {
  return Array.from(cronJobs.values()).map(j => ({
    workflowId: j.workflowId,
    cron: j.cron,
    lastRun: j.lastRun
  }));
}
