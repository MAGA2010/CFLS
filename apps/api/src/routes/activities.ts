import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppConfig } from '../config.js';
import type { Database } from '../db.js';
import { errors } from '../errors.js';
import { requireAuth } from '../security.js';
import { parsePagination } from '../validation.js';

const activityCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    location: z.string().trim().max(200).optional(),
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    status: z.enum(['scheduled', 'cancelled', 'finished']).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (new Date(value.endsAt) <= new Date(value.startsAt)) {
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'endsAt must be after startsAt' });
    }
  });

const registrationSchema = z
  .object({
    testName: z.string().trim().min(1).max(40),
    testContact: z.string().trim().min(3).max(100),
  })
  .strict();

interface ActivityRow extends Record<string, unknown> {
  id: string;
  title: string;
  location: string | null;
  starts_at: string | Date;
  ends_at: string | Date;
  status: string;
  is_test: boolean;
  created_at: string | Date;
}

function publicActivity(row: ActivityRow) {
  return {
    id: row.id,
    title: row.title,
    location: row.location,
    startsAt: new Date(row.starts_at).toISOString(),
    endsAt: new Date(row.ends_at).toISOString(),
    status: row.status,
  };
}

export async function activityRoutes(app: FastifyInstance, db: Database, config: AppConfig): Promise<void> {
  // Public: list scheduled/finished activities (cancelled hidden).
  app.get('/v1/public/activities', async (request, reply) => {
    const { page, pageSize, offset } = parsePagination(request.query as Record<string, unknown>);
    const count = await db.query<{ total: string }>(
      `SELECT count(*) AS total FROM activities WHERE status <> 'cancelled'`,
    );
    const rows = await db.query<ActivityRow>(
      `SELECT * FROM activities WHERE status <> 'cancelled'
       ORDER BY starts_at ASC LIMIT $1 OFFSET $2`,
      [pageSize, offset],
    );
    return reply.send({
      data: rows.rows.map(publicActivity),
      meta: { page, pageSize, total: Number(count.rows[0]?.total ?? 0) },
      requestId: request.id,
    });
  });

  app.get('/v1/public/activities/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const result = await db.query<ActivityRow>(`SELECT * FROM activities WHERE id = $1 AND status <> 'cancelled'`, [id]);
    const row = result.rows[0];
    if (!row) throw errors.notFound();
    return reply.send({ data: publicActivity(row), requestId: request.id });
  });

  // Public test registration (synthetic, rate-limited by global API limiter).
  app.post('/v1/public/activities/:id/registrations', async (request, reply) => {
    if (!config.inquiryEnabled) throw errors.notFound();
    const { id } = request.params as { id: string };
    const body = registrationSchema.parse(request.body);
    const activity = await db.query<ActivityRow>(`SELECT * FROM activities WHERE id = $1`, [id]);
    const target = activity.rows[0];
    if (!target || target.status === 'cancelled') throw errors.notFound();
    if (target.status === 'finished') throw errors.conflict('Activity is finished');
    const regId = randomUUID();
    await db.query(
      `INSERT INTO activity_registrations (id, activity_id, test_name, test_contact, is_test)
       VALUES ($1,$2,$3,$4,true)`,
      [regId, id, body.testName, body.testContact],
    );
    return reply.status(201).send({ data: { id: regId, activityId: id, status: 'new' }, requestId: request.id });
  });

  // Admin: create activity.
  app.post('/v1/admin/activities', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'content.create', { write: true });
    const body = activityCreateSchema.parse(request.body);
    const id = randomUUID();
    await db.query(
      `INSERT INTO activities (id, title, location, starts_at, ends_at, status, is_test)
       VALUES ($1,$2,$3,$4,$5,$6,true)`,
      [id, body.title, body.location ?? null, body.startsAt, body.endsAt, body.status ?? 'scheduled'],
    );
    const row = await db.query<ActivityRow>(`SELECT * FROM activities WHERE id=$1`, [id]);
    return reply.status(201).send({ data: publicActivity(row.rows[0]!), requestId: request.id });
  });

  // Admin: list all activities incl. cancelled, with registration counts.
  app.get('/v1/admin/activities', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'content.list');
    const rows = await db.query<ActivityRow & { registration_count: string }>(
      `SELECT a.*, (SELECT count(*) FROM activity_registrations r WHERE r.activity_id = a.id) AS registration_count
         FROM activities a ORDER BY starts_at DESC LIMIT 100`,
    );
    return reply.send({
      data: rows.rows.map((row) => ({ ...publicActivity(row), registrationCount: Number(row.registration_count) })),
      requestId: request.id,
    });
  });

  // Admin: change status.
  app.patch('/v1/admin/activities/:id', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'content.update', { write: true });
    const { id } = request.params as { id: string };
    const body = z.object({ status: z.enum(['scheduled', 'cancelled', 'finished']) }).strict().parse(request.body);
    const result = await db.query<ActivityRow>(
      `UPDATE activities SET status=$1 WHERE id=$2 RETURNING *`,
      [body.status, id],
    );
    if (result.rowCount === 0) throw errors.notFound();
    return reply.send({ data: publicActivity(result.rows[0]!), requestId: request.id });
  });

  // Admin: list registrations for an activity.
  app.get('/v1/admin/activities/:id/registrations', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'inquiry.read');
    const { id } = request.params as { id: string };
    const rows = await db.query<{
      id: string; test_name: string; test_contact: string; status: string; created_at: string | Date;
    }>(
      `SELECT id, test_name, test_contact, status, created_at FROM activity_registrations
        WHERE activity_id=$1 ORDER BY created_at DESC`,
      [id],
    );
    return reply.send({
      data: rows.rows.map((row) => ({
        id: row.id,
        testName: row.test_name,
        testContact: row.test_contact,
        status: row.status,
        createdAt: new Date(row.created_at).toISOString(),
      })),
      requestId: request.id,
    });
  });
}
