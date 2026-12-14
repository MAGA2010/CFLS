import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppConfig } from '../config.js';
import { TYPE_CATEGORY_SET } from '../constants.js';
import type { Database } from '../db.js';
import { errors } from '../errors.js';
import { requireAuth } from '../security.js';

const grantSchema = z
  .object({
    userId: z.string().uuid(),
    type: z.string().min(1).max(40),
    category: z.string().min(1).max(40),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!TYPE_CATEGORY_SET.has(`${value.type}:${value.category}`)) {
      ctx.addIssue({ code: 'custom', path: ['category'], message: 'Invalid type/category pair' });
    }
  });

export async function categoryGrantRoutes(app: FastifyInstance, db: Database, config: AppConfig): Promise<void> {
  // List grants for a user (admin only).
  app.get('/v1/admin/users/:id/category-grants', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'audit.read');
    const { id } = request.params as { id: string };
    const result = await db.query<{ type: string; category: string }>(
      'SELECT type, category FROM user_category_grants WHERE user_id = $1 ORDER BY type, category',
      [id],
    );
    return reply.send({
      data: result.rows.map((row) => ({ type: row.type, category: row.category })),
      requestId: request.id,
    });
  });

  // Grant a column to a user (admin only).
  app.put('/v1/admin/users/:id/category-grants', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'audit.read', { write: true });
    const { id } = request.params as { id: string };
    const body = grantSchema.parse({ ...(request.body as object), userId: id });
    const user = await db.query('SELECT id FROM users WHERE id = $1', [id]);
    if (user.rowCount === 0) throw errors.notFound();
    await db.query(
      `INSERT INTO user_category_grants (user_id, type, category)
       VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
      [id, body.type, body.category],
    );
    return reply.status(201).send({ data: { userId: id, type: body.type, category: body.category }, requestId: request.id });
  });

  // Revoke a column grant (admin only).
  app.delete('/v1/admin/users/:id/category-grants', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'audit.read', { write: true });
    const { id } = request.params as { id: string };
    const type = typeof (request.query as Record<string, unknown>).type === 'string'
      ? (request.query as Record<string, string>).type
      : undefined;
    const category = typeof (request.query as Record<string, unknown>).category === 'string'
      ? (request.query as Record<string, string>).category
      : undefined;
    if (!type || !category || !TYPE_CATEGORY_SET.has(`${type}:${category}`)) {
      throw errors.validation('type and category query params are required and must be valid');
    }
    await db.query('DELETE FROM user_category_grants WHERE user_id=$1 AND type=$2 AND category=$3', [id, type, category]);
    return reply.status(204).send();
  });
}
