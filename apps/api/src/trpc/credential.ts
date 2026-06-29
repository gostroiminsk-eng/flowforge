import { z } from 'zod';
import { router, protectedProcedure } from './index';
import { select, selectOne, insert, update, remove } from '../db';
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
const ALGORITHM = 'aes-256-gcm';

function encrypt(text: string): { encrypted: string; iv: string; authTag: string } {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return { encrypted, iv: iv.toString('hex'), authTag };
}

function decrypt(encrypted: string, iv: string, authTag: string): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    Buffer.from(ENCRYPTION_KEY, 'hex'),
    Buffer.from(iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(authTag, 'hex'));
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export const credentialRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return select('credentials', 'created_by = ?', [ctx.user.id])
      .map((c: any) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        shared: c.shared,
        createdAt: c.created_at
      }));
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const cred = selectOne('credentials', 'id = ? AND created_by = ?', [input.id, ctx.user.id]);
      if (!cred) throw new Error('Credential not found');

      const decryptedData = decrypt(cred.data, cred.iv, cred.auth_tag);
      return {
        id: cred.id,
        name: cred.name,
        type: cred.type,
        data: JSON.parse(decryptedData),
        shared: cred.shared,
        createdAt: cred.created_at
      };
    }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      type: z.string().min(1),
      data: z.record(z.any())
    }))
    .mutation(async ({ input, ctx }) => {
      const { encrypted, iv, authTag } = encrypt(JSON.stringify(input.data));

      const cred = insert('credentials', {
        name: input.name,
        type: input.type,
        data: encrypted,
        iv,
        auth_tag: authTag,
        created_by: ctx.user.id
      });

      return { id: cred.id, name: cred.name, type: cred.type };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      name: z.string().min(1).optional(),
      data: z.record(z.any()).optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const updates: Record<string, any> = {};
      if (input.name) updates.name = input.name;
      if (input.data) {
        const { encrypted, iv, authTag } = encrypt(JSON.stringify(input.data));
        updates.data = encrypted;
        updates.iv = iv;
        updates.auth_tag = authTag;
      }

      update('credentials', updates, 'id = ? AND created_by = ?', [input.id, ctx.user.id]);
      const cred = selectOne('credentials', 'id = ?', [input.id]);
      return { id: cred.id, name: cred.name, type: cred.type };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      remove('credentials', 'id = ? AND created_by = ?', [input.id, ctx.user.id]);
      return { success: true };
    }),

  getCredentialTypes: protectedProcedure.query(() => {
    return [
      { name: 'httpBasic', displayName: 'HTTP Basic Auth', properties: ['user', 'password'] },
      { name: 'httpHeader', displayName: 'HTTP Header Auth', properties: ['name', 'value'] },
      { name: 'slack', displayName: 'Slack', properties: ['accessToken'] },
      { name: 'googleSheets', displayName: 'Google Sheets OAuth2', properties: ['clientId', 'clientSecret', 'refreshToken'] },
      { name: 'smtp', displayName: 'SMTP', properties: ['host', 'port', 'user', 'password', 'secure'] },
      { name: 'postgres', displayName: 'PostgreSQL', properties: ['host', 'port', 'database', 'user', 'password', 'ssl'] },
      { name: 'mysql', displayName: 'MySQL', properties: ['host', 'port', 'database', 'user', 'password'] },
      { name: 'openai', displayName: 'OpenAI API Key', properties: ['apiKey'] }
    ];
  })
});
