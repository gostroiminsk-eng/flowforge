import { z } from 'zod';
import { router, protectedProcedure } from './index';
import { select, selectOne, insert, update, remove } from '../db';

export const environmentRouter = router({
  list: protectedProcedure.query(async () => {
    return select('environments', '1=1 ORDER BY name');
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const env = selectOne('environments', 'id = ?', [input.id]);
      if (!env) throw new Error('Environment not found');
      return env;
    }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      type: z.enum(['dev', 'stage', 'prod']),
      color: z.string().optional(),
      isDefault: z.boolean().optional()
    }))
    .mutation(async ({ input }) => {
      if (input.isDefault) {
        // Unset other defaults
        update('environments', { is_default: 0 }, 'is_default = ?', [1]);
      }
      return insert('environments', {
        name: input.name,
        type: input.type,
        color: input.color || null,
        is_default: input.isDefault ? 1 : 0
      });
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      name: z.string().min(1).optional(),
      type: z.enum(['dev', 'stage', 'prod']).optional(),
      color: z.string().optional(),
      isDefault: z.boolean().optional()
    }))
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      const dbUpdates: Record<string, any> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.type !== undefined) dbUpdates.type = updates.type;
      if (updates.color !== undefined) dbUpdates.color = updates.color;
      if (updates.isDefault !== undefined) {
        if (updates.isDefault) update('environments', { is_default: 0 }, 'is_default = ?', [1]);
        dbUpdates.is_default = updates.isDefault ? 1 : 0;
      }
      update('environments', dbUpdates, 'id = ?', [id]);
      return selectOne('environments', 'id = ?', [id]);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      remove('environment_variables', 'environment_id = ?', [input.id]);
      remove('environments', 'id = ?', [input.id]);
      return { success: true };
    }),

  // Environment variables
  listVariables: protectedProcedure
    .input(z.object({ environmentId: z.string() }))
    .query(async ({ input }) => {
      return select('environment_variables', 'environment_id = ?', [input.environmentId]);
    }),

  setVariable: protectedProcedure
    .input(z.object({
      environmentId: z.string(),
      key: z.string().min(1),
      value: z.string(),
      secret: z.boolean().optional()
    }))
    .mutation(async ({ input }) => {
      const existing = selectOne('environment_variables', 'environment_id = ? AND key = ?', [input.environmentId, input.key]);
      if (existing) {
        update('environment_variables', {
          value: input.value,
          secret: input.secret ? 1 : 0
        }, 'id = ?', [existing.id]);
        return { id: existing.id, key: input.key, updated: true };
      }
      const v = insert('environment_variables', {
        environment_id: input.environmentId,
        key: input.key,
        value: input.value,
        secret: input.secret ? 1 : 0
      });
      return { id: v.id, key: input.key, created: true };
    }),

  deleteVariable: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      remove('environment_variables', 'id = ?', [input.id]);
      return { success: true };
    })
});
