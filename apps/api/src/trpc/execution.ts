import { z } from 'zod';
import { router, protectedProcedure } from './index';
import { select, selectOne, insert, update, remove, sqlite } from '../db';

export const executionRouter = router({
  list: protectedProcedure
    .input(z.object({
      workflowId: z.string().optional(),
      status: z.enum(['queued', 'running', 'success', 'error', 'cancelled']).optional(),
      limit: z.number().min(1).max(100).default(50),
      offset: z.number().min(0).default(0)
    }))
    .query(async ({ input }) => {
      let where = '1=1';
      const params: any[] = [];

      if (input.workflowId) {
        where += ' AND workflow_id = ?';
        params.push(input.workflowId);
      }
      if (input.status) {
        where += ' AND status = ?';
        params.push(input.status);
      }

      const rows = select(
        'executions',
        `${where} ORDER BY started_at DESC LIMIT ? OFFSET ?`,
        [...params, input.limit, input.offset]
      );

      // Enrich with workflow names
      return rows.map((row: any) => {
        const wf = selectOne('workflows', 'id = ?', [row.workflow_id]);
        return {
          ...row,
          workflow_name: wf?.name || 'Unknown Workflow',
          trigger_data: JSON.parse(row.trigger_data || '{}')
        };
      });
    }),

  stats: protectedProcedure.query(async () => {
    const total = (sqlite.prepare('SELECT COUNT(*) as count FROM executions').get() as any).count;
    const success = (sqlite.prepare("SELECT COUNT(*) as count FROM executions WHERE status = 'success'").get() as any).count;
    const error = (sqlite.prepare("SELECT COUNT(*) as count FROM executions WHERE status = 'error'").get() as any).count;
    const running = (sqlite.prepare("SELECT COUNT(*) as count FROM executions WHERE status = 'running'").get() as any).count;
    const avgDuration = (sqlite.prepare("SELECT AVG(duration) as avg FROM executions WHERE duration IS NOT NULL").get() as any).avg;

    return {
      total,
      success,
      error,
      running,
      successRate: total > 0 ? Math.round((success / total) * 100) : 0,
      avgDuration: avgDuration ? Math.round(avgDuration) : null
    };
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const execution = selectOne('executions', 'id = ?', [input.id]);
      if (!execution) throw new Error('Execution not found');

      const nodes = select('execution_nodes', 'execution_id = ?', [input.id]);
      const wf = selectOne('workflows', 'id = ?', [execution.workflow_id]);

      return {
        ...execution,
        workflow_name: wf?.name || 'Unknown Workflow',
        trigger_data: JSON.parse(execution.trigger_data || '{}'),
        data: JSON.parse(execution.data || '{}'),
        nodes: nodes.map((n: any) => ({
          ...n,
          input_data: JSON.parse(n.input_data || 'null'),
          output_data: JSON.parse(n.output_data || 'null'),
          error: n.error ? JSON.parse(n.error) : null
        }))
      };
    }),

  triggerManual: protectedProcedure
    .input(z.object({ workflowId: z.string(), data: z.any().optional() }))
    .mutation(async ({ input, ctx }) => {
      const execution = insert('executions', {
        workflow_id: input.workflowId,
        status: 'queued',
        trigger_data: input.data || { source: 'manual' },
        created_by: ctx.user.id
      });

      return execution;
    }),

  cancel: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      update('executions', {
        status: 'cancelled',
        finished_at: new Date().toISOString()
      }, 'id = ?', [input.id]);
      return selectOne('executions', 'id = ?', [input.id]);
    }),

  retry: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const original = selectOne('executions', 'id = ?', [input.id]);
      if (!original) throw new Error('Execution not found');

      const retry = insert('executions', {
        workflow_id: original.workflow_id,
        status: 'queued',
        trigger_data: original.trigger_data,
        created_by: ctx.user.id
      });

      return { executionId: retry.id, workflowId: original.workflow_id };
    }),

  getNodeExecutionData: protectedProcedure
    .input(z.object({ executionId: z.string(), nodeName: z.string() }))
    .query(async ({ input }) => {
      return selectOne('execution_nodes', 'execution_id = ? AND node_name = ?', [input.executionId, input.nodeName]);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      remove('execution_nodes', 'execution_id = ?', [input.id]);
      remove('executions', 'id = ?', [input.id]);
      return { success: true };
    }),

  deleteAll: protectedProcedure
    .mutation(async () => {
      remove('execution_nodes', '1=1');
      remove('executions', '1=1');
      return { success: true };
    })
});
