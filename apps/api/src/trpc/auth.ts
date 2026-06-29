import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from './index';
import { selectOne, insert, update } from '../db';
import { hashPassword, verifyPassword, generateToken } from '../auth/middleware';

export const authRouter = router({
  register: publicProcedure
    .input(z.object({
      email: z.string().email(),
      password: z.string().min(6),
      firstName: z.string().optional(),
      lastName: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      const existing = selectOne('users', 'email = ?', [input.email]);
      if (existing) {
        throw new Error('Email already registered');
      }

      const passwordHash = await hashPassword(input.password);
      const user = insert('users', {
        email: input.email,
        password_hash: passwordHash,
        first_name: input.firstName || null,
        last_name: input.lastName || null
      });

      const token = generateToken({ id: user.id, email: user.email });
      return {
        user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name },
        token
      };
    }),

  login: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string() }))
    .mutation(async ({ input }) => {
      const user = selectOne('users', 'email = ?', [input.email]);
      if (!user || !await verifyPassword(input.password, user.password_hash)) {
        throw new Error('Invalid email or password');
      }

      if (!user.is_active) {
        throw new Error('Account is disabled');
      }

      const token = generateToken({ id: user.id, email: user.email });
      return {
        user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name },
        token
      };
    }),

  me: protectedProcedure.query(async ({ ctx }) => {
    const user = selectOne('users', 'id = ?', [ctx.user.id]);
    if (!user) throw new Error('User not found');
    return { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, avatarUrl: user.avatar_url };
  }),

  updateProfile: protectedProcedure
    .input(z.object({
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      avatarUrl: z.string().optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const updates: Record<string, any> = {};
      if (input.firstName !== undefined) updates.first_name = input.firstName;
      if (input.lastName !== undefined) updates.last_name = input.lastName;
      if (input.avatarUrl !== undefined) updates.avatar_url = input.avatarUrl;
      updates.updated_at = new Date().toISOString();
      update('users', updates, 'id = ?', [ctx.user.id]);
      const user = selectOne('users', 'id = ?', [ctx.user.id]);
      return { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name };
    }),

  changePassword: protectedProcedure
    .input(z.object({ currentPassword: z.string(), newPassword: z.string().min(6) }))
    .mutation(async ({ input, ctx }) => {
      const user = selectOne('users', 'id = ?', [ctx.user.id]);
      if (!user || !await verifyPassword(input.currentPassword, user.password_hash)) {
        throw new Error('Current password is incorrect');
      }

      const passwordHash = await hashPassword(input.newPassword);
      update('users', { password_hash: passwordHash, updated_at: new Date().toISOString() }, 'id = ?', [ctx.user.id]);
      return { success: true };
    })
});
