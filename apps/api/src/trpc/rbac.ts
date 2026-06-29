import { z } from 'zod';
import { router, protectedProcedure, publicProcedure } from './index';
import { select, selectOne, insert, update, remove, sqlite } from '../db';
import { hashPassword } from '../auth/middleware';

export const rbacRouter = router({
  // === Roles ===
  listRoles: protectedProcedure.query(async () => {
    return select('roles', '1=1 ORDER BY name');
  }),

  getRole: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const role = selectOne('roles', 'id = ?', [input.id]);
      if (!role) throw new Error('Role not found');
      const perms = select('permissions', 'id IN (SELECT permission_id FROM role_permissions WHERE role_id = ?)', [input.id]);
      return { ...role, permissions: perms };
    }),

  createRole: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      description: z.string().optional(),
      permissionIds: z.array(z.string()).default([])
    }))
    .mutation(async ({ input }) => {
      const existing = selectOne('roles', 'name = ?', [input.name]);
      if (existing) throw new Error('Role name already exists');

      const role = insert('roles', {
        name: input.name,
        description: input.description || null,
        is_system: 0
      });

      const insertRolePerm = sqlite.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
      for (const permId of input.permissionIds) {
        insertRolePerm.run(role.id, permId);
      }

      return role;
    }),

  updateRole: protectedProcedure
    .input(z.object({
      id: z.string(),
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      permissionIds: z.array(z.string()).optional()
    }))
    .mutation(async ({ input }) => {
      const role = selectOne('roles', 'id = ?', [input.id]);
      if (!role) throw new Error('Role not found');
      if (role.is_system) throw new Error('Cannot modify system roles');

      const { id, permissionIds, ...updates } = input;
      if (updates.name !== undefined) update('roles', updates, 'id = ?', [id]);

      if (permissionIds !== undefined) {
        sqlite.prepare('DELETE FROM role_permissions WHERE role_id = ?').run(id);
        const insertRolePerm = sqlite.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
        for (const permId of permissionIds) {
          insertRolePerm.run(id, permId);
        }
      }

      return selectOne('roles', 'id = ?', [id]);
    }),

  deleteRole: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const role = selectOne('roles', 'id = ?', [input.id]);
      if (!role) throw new Error('Role not found');
      if (role.is_system) throw new Error('Cannot delete system roles');

      sqlite.prepare('DELETE FROM user_roles WHERE role_id = ?').run(input.id);
      sqlite.prepare('DELETE FROM role_permissions WHERE role_id = ?').run(input.id);
      remove('roles', 'id = ?', [input.id]);
      return { success: true };
    }),

  // === Permissions ===
  listPermissions: protectedProcedure.query(async () => {
    return select('permissions', '1=1 ORDER BY resource, action');
  }),

  // === User Roles ===
  listUsers: protectedProcedure.query(async () => {
    const users = select('users', '1=1 ORDER BY email');
    return users.map((u: any) => {
      const roles = select('roles', 'id IN (SELECT role_id FROM user_roles WHERE user_id = ?)', [u.id]);
      return {
        id: u.id,
        email: u.email,
        firstName: u.first_name,
        lastName: u.last_name,
        isActive: u.is_active,
        createdAt: u.created_at,
        roles
      };
    });
  }),

  getUserRoles: protectedProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      return select('roles', 'id IN (SELECT role_id FROM user_roles WHERE user_id = ?)', [input.userId]);
    }),

  assignRole: protectedProcedure
    .input(z.object({ userId: z.string(), roleId: z.string() }))
    .mutation(async ({ input }) => {
      const existing = selectOne('user_roles', 'user_id = ? AND role_id = ?', [input.userId, input.roleId]);
      if (!existing) {
        insert('user_roles', { user_id: input.userId, role_id: input.roleId });
      }
      return { success: true };
    }),

  removeRole: protectedProcedure
    .input(z.object({ userId: z.string(), roleId: z.string() }))
    .mutation(async ({ input }) => {
      remove('user_roles', 'user_id = ? AND role_id = ?', [input.userId, input.roleId]);
      return { success: true };
    }),

  // === User Management ===
  createUser: protectedProcedure
    .input(z.object({
      email: z.string().email(),
      password: z.string().min(6),
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      roleIds: z.array(z.string()).default([])
    }))
    .mutation(async ({ input }) => {
      const existing = selectOne('users', 'email = ?', [input.email]);
      if (existing) throw new Error('Email already registered');

      const passwordHash = await hashPassword(input.password);
      const user = insert('users', {
        email: input.email,
        password_hash: passwordHash,
        first_name: input.firstName || null,
        last_name: input.lastName || null
      });

      const insertUserRole = sqlite.prepare('INSERT OR IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)');
      for (const roleId of input.roleIds) {
        insertUserRole.run(user.id, roleId);
      }

      return { id: user.id, email: user.email };
    }),

  updateUser: protectedProcedure
    .input(z.object({
      id: z.string(),
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      isActive: z.boolean().optional()
    }))
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      const dbUpdates: Record<string, any> = {};
      if (updates.firstName !== undefined) dbUpdates.first_name = updates.firstName;
      if (updates.lastName !== undefined) dbUpdates.last_name = updates.lastName;
      if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive ? 1 : 0;
      dbUpdates.updated_at = new Date().toISOString();
      update('users', dbUpdates, 'id = ?', [id]);
      return selectOne('users', 'id = ?', [id]);
    }),

  deleteUser: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      sqlite.prepare('DELETE FROM user_roles WHERE user_id = ?').run(input.id);
      remove('users', 'id = ?', [input.id]);
      return { success: true };
    }),

  // === Check user permissions (for middleware) ===
  getUserPermissions: protectedProcedure
    .query(async ({ ctx }) => {
      const perms = select(
        'permissions',
        'id IN (SELECT rp.permission_id FROM role_permissions rp INNER JOIN user_roles ur ON rp.role_id = ur.role_id WHERE ur.user_id = ?)',
        [ctx.user.id]
      );
      return perms;
    })
});
