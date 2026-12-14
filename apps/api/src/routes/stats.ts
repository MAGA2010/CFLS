import type { FastifyInstance } from 'fastify';
import type { AppConfig } from '../config.js';
import type { Database } from '../db.js';
import { requireAuth } from '../security.js';

interface CountRow extends Record<string, unknown> {
  count: string;
}

/**
 * Dashboard overview for the admin console (item 11). Visible to every
 * authenticated admin-console role; the numbers are aggregate counts only and
 * never include content bodies or inquiry contact details.
 */
export async function statsRoutes(app: FastifyInstance, db: Database, config: AppConfig): Promise<void> {
  app.get('/v1/admin/stats', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'content.list');

    const statusRows = await db.query<{ status: string; count: string }>(
      `SELECT status, count(*) AS count FROM contents GROUP BY status`,
    );
    const byStatus: Record<string, number> = {
      draft: 0,
      pending_review: 0,
      approved: 0,
      published: 0,
    };
    for (const row of statusRows.rows) byStatus[row.status] = Number(row.count);

    const pendingReview = byStatus.pending_review;
    const publishedLast7Days = await db.query<CountRow>(
      `SELECT count(*) AS count FROM contents
        WHERE status = 'published' AND published_at >= now() - interval '7 days'`,
    );
    const inquiryCount = await db.query<CountRow>(`SELECT count(*) AS count FROM inquiries`);
    const recentActions = await db.query<{
      id: string;
      actor_id: string | null;
      action: string;
      target_type: string;
      target_id: string | null;
      result: string;
      created_at: string | Date;
    }>(
      `SELECT id, actor_id, action, target_type, target_id, result, created_at
         FROM audit_events ORDER BY created_at DESC, id DESC LIMIT 10`,
    );

    return reply.send({
      data: {
        byStatus,
        pendingReview,
        publishedLast7Days: Number(publishedLast7Days.rows[0]?.count ?? 0),
        testInquiries: Number(inquiryCount.rows[0]?.count ?? 0),
        recentActions: recentActions.rows.map((row) => ({
          id: row.id,
          actorId: row.actor_id,
          action: row.action,
          targetType: row.target_type,
          targetId: row.target_id,
          result: row.result,
          createdAt: new Date(row.created_at).toISOString(),
        })),
      },
      requestId: request.id,
    });
  });
}
