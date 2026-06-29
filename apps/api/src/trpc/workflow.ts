import { z } from 'zod';
import { router, protectedProcedure } from './index';
import { select, selectOne, insert, update, remove, sqlite } from '../db';

export const workflowRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      search: z.string().optional(),
      status: z.enum(['draft', 'active', 'inactive']).optional()
    }))
    .query(async ({ input, ctx }) => {
      let where = 'created_by = ?';
      const params: any[] = [ctx.user.id];

      if (input.search) {
        where += ' AND name LIKE ?';
        params.push(`%${input.search}%`);
      }
      if (input.status) {
        where += ' AND status = ?';
        params.push(input.status);
      }

      const data = select('workflows', `${where} ORDER BY updated_at DESC LIMIT ? OFFSET ?`, [...params, input.limit, input.offset]);
      const countRow = sqlite.prepare(`SELECT COUNT(*) as count FROM workflows WHERE ${where}`).get(...params) as any;
      const total = countRow?.count ?? 0;

      return { data, total };
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const workflow = selectOne('workflows', 'id = ?', [input.id]);
      if (!workflow) throw new Error('Workflow not found');
      return {
        ...workflow,
        nodes: JSON.parse(workflow.nodes || '[]'),
        connections: JSON.parse(workflow.connections || '[]'),
        tags: JSON.parse(workflow.tags || '[]'),
        settings: JSON.parse(workflow.settings || '{}')
      };
    }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      description: z.string().optional(),
      nodes: z.any().default([]),
      connections: z.any().default([]),
      tags: z.array(z.string()).default([])
    }))
    .mutation(async ({ input, ctx }) => {
      const workflow = insert('workflows', {
        name: input.name,
        description: input.description || null,
        nodes: input.nodes,
        connections: input.connections,
        tags: input.tags,
        created_by: ctx.user.id
      });
      return {
        ...workflow,
        nodes: JSON.parse(workflow.nodes || '[]'),
        connections: JSON.parse(workflow.connections || '[]'),
        tags: JSON.parse(workflow.tags || '[]')
      };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      nodes: z.any().optional(),
      connections: z.any().optional(),
      status: z.enum(['draft', 'active', 'inactive']).optional(),
      tags: z.array(z.string()).optional(),
      settings: z.any().optional()
    }))
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      const dbUpdates: Record<string, any> = { updated_at: new Date().toISOString() };
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.nodes !== undefined) dbUpdates.nodes = updates.nodes;
      if (updates.connections !== undefined) dbUpdates.connections = updates.connections;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
      if (updates.settings !== undefined) dbUpdates.settings = updates.settings;
      update('workflows', dbUpdates, 'id = ?', [id]);
      const workflow = selectOne('workflows', 'id = ?', [id]);
      return {
        ...workflow,
        nodes: JSON.parse(workflow.nodes || '[]'),
        connections: JSON.parse(workflow.connections || '[]'),
        tags: JSON.parse(workflow.tags || '[]')
      };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      remove('workflows', 'id = ?', [input.id]);
      return { success: true };
    }),

  activate: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      update('workflows', { status: 'active', updated_at: new Date().toISOString() }, 'id = ?', [input.id]);
      return selectOne('workflows', 'id = ?', [input.id]);
    }),

  deactivate: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      update('workflows', { status: 'inactive', updated_at: new Date().toISOString() }, 'id = ?', [input.id]);
      return selectOne('workflows', 'id = ?', [input.id]);
    }),

  publishVersion: protectedProcedure
    .input(z.object({ id: z.string(), changelog: z.string().optional() }))
    .mutation(async ({ input, ctx }) => {
      const workflow = selectOne('workflows', 'id = ?', [input.id]);
      if (!workflow) throw new Error('Workflow not found');

      const lastVersions = select('workflow_versions', 'workflow_id = ? ORDER BY version DESC LIMIT 1', [input.id]);
      const newVersion = (lastVersions[0]?.version ?? 0) + 1;

      const version = insert('workflow_versions', {
        workflow_id: input.id,
        version: newVersion,
        nodes: workflow.nodes,
        connections: workflow.connections,
        changelog: input.changelog || null,
        published_by: ctx.user.id
      });

      return version;
    }),

  getVersions: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      return select('workflow_versions', 'workflow_id = ? ORDER BY version DESC', [input.id]);
    }),

  duplicate: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const original = selectOne('workflows', 'id = ?', [input.id]);
      if (!original) throw new Error('Workflow not found');

      const duplicate = insert('workflows', {
        name: `${original.name} (Copy)`,
        description: original.description,
        nodes: original.nodes,
        connections: original.connections,
        settings: original.settings,
        tags: original.tags,
        created_by: ctx.user.id
      });

      return {
        ...duplicate,
        nodes: JSON.parse(duplicate.nodes || '[]'),
        connections: JSON.parse(duplicate.connections || '[]'),
        tags: JSON.parse(duplicate.tags || '[]')
      };
    })
});
