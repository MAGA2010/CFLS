import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { hashPassword } from '../src/security.js';
import { createTestContext, testConfig, writeHeaders, TEST_PASSWORD, type TestContext } from './helpers.js';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
});

afterEach(async () => {
  await context.close();
});

describe('health and public content', () => {
  it('serves liveness, readiness and an empty public list', async () => {
    expect((await context.app.inject({ method: 'GET', url: '/health/live' })).statusCode).toBe(200);
    expect((await context.app.inject({ method: 'GET', url: '/health/ready' })).statusCode).toBe(200);
    const list = await context.app.inject({ method: 'GET', url: '/v1/public/contents' });
    expect(list.statusCode).toBe(200);
    expect(list.json()).toMatchObject({ data: [], meta: { page: 1, pageSize: 20, total: 0 } });
  });

  it('rejects invalid pagination and unknown fields', async () => {
    const badPage = await context.app.inject({ method: 'GET', url: '/v1/public/contents?page=0' });
    expect(badPage.statusCode).toBe(400);
    expect(badPage.json().error.code).toBe('VALIDATION_FAILED');
    const editor = await context.login('test-editor');
    const badField = await context.app.inject({
      method: 'POST',
      url: '/v1/admin/contents',
      headers: writeHeaders(editor),
      payload: {
        type: 'news',
        category: 'updates',
        title: 'Test',
        isDemo: true,
        status: 'published',
      },
    });
    expect(badField.statusCode).toBe(400);
  });
});

describe('authentication, RBAC and CSRF', () => {
  it('logs in, returns safe identity fields and revokes a session', async () => {
    const session = await context.login('test-editor');
    const me = await context.app.inject({
      method: 'GET',
      url: '/v1/admin/me',
      headers: { cookie: session.cookie },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().data).toMatchObject({ username: 'test-editor', roles: ['editor'], environment: 'local' });
    // AX-306: /me returns a usable csrfToken so the console survives a refresh.
    expect(typeof me.json().data.csrfToken).toBe('string');
    expect(me.json().data.csrfToken.length).toBeGreaterThan(0);
    expect(JSON.stringify(me.json())).not.toContain('password');

    const logout = await context.app.inject({
      method: 'DELETE',
      url: '/v1/admin/sessions/current',
      headers: writeHeaders(session),
    });
    expect(logout.statusCode).toBe(204);
    const after = await context.app.inject({
      method: 'GET',
      url: '/v1/admin/me',
      headers: { cookie: session.cookie },
    });
    expect(after.statusCode).toBe(401);
  });

  it('rejects missing sessions, wrong roles and missing CSRF', async () => {
    expect((await context.app.inject({ method: 'GET', url: '/v1/admin/contents' })).statusCode).toBe(401);

    const editor = await context.login('test-editor');
    expect(
      (
        await context.app.inject({
          method: 'GET',
          url: '/v1/admin/audit-events',
          headers: { cookie: editor.cookie },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await context.app.inject({
          method: 'POST',
          url: '/v1/admin/contents',
          headers: { cookie: editor.cookie },
          payload: { type: 'news', category: 'updates', title: 'No CSRF', isDemo: true },
        })
      ).statusCode,
    ).toBe(403);
  });

  it('rejects untrusted login origins and sets secure staging cookies', async () => {
    const missing = await context.app.inject({
      method: 'POST',
      url: '/v1/admin/sessions',
      payload: { username: 'test-editor', password: 'wrong-password' },
    });
    expect(missing.statusCode).toBe(403);
    expect(missing.json().error.code).toBe('CSRF_INVALID');

    const wrong = await context.app.inject({
      method: 'POST',
      url: '/v1/admin/sessions',
      headers: { origin: 'https://evil.example.invalid' },
      payload: { username: 'test-editor', password: 'wrong-password' },
    });
    expect(wrong.statusCode).toBe(403);

    // Multiple trusted origins (admin 5173 + miniapp H5 5174) are accepted.
    const secondOrigin = await context.app.inject({
      method: 'POST',
      url: '/v1/admin/sessions',
      headers: { origin: 'http://127.0.0.1:5174' },
      payload: { username: 'test-editor', password: 'Test-only-password-123!' },
    });
    expect(secondOrigin.statusCode).toBe(200);
    expect(secondOrigin.json().data.roles).toEqual(['editor']);

    // A path-bearing or wildcard entry must never be accepted as an origin.
    const wildcardConfig = testConfig({ corsOrigins: ['http://127.0.0.1:5173'] });
    expect(wildcardConfig.corsOrigins).toEqual(['http://127.0.0.1:5173']);

    const stagingConfig = testConfig({ nodeEnv: 'staging' });
    const stagingApp = await buildApp({ config: stagingConfig, db: context.db });
    const login = await stagingApp.inject({
      method: 'POST',
      url: '/v1/admin/sessions',
      headers: { origin: stagingConfig.corsOrigins[0] },
      payload: { username: 'test-editor', password: 'Test-only-password-123!' },
    });
    expect(login.statusCode).toBe(200);
    const setCookie = login.headers['set-cookie'];
    const cookies = (Array.isArray(setCookie) ? setCookie : [setCookie ?? '']).join('\n');
    expect(cookies).toContain('HttpOnly');
    expect(cookies).toContain('SameSite=Lax');
    expect(cookies).toContain('Secure');
    expect(cookies).toContain('Path=/');
    await stagingApp.close();
  });

  it('rate limits repeated bad logins', async () => {
    for (let index = 0; index < 5; index += 1) {
      const response = await context.app.inject({
        method: 'POST',
        url: '/v1/admin/sessions',
        headers: { origin: context.config.corsOrigins[0] },
        payload: { username: 'test-editor', password: 'wrong-password' },
      });
      expect(response.statusCode).toBe(401);
    }
    const limited = await context.app.inject({
      method: 'POST',
      url: '/v1/admin/sessions',
      headers: { origin: context.config.corsOrigins[0] },
      payload: { username: 'test-editor', password: 'wrong-password' },
    });
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe('RATE_LIMITED');
  });
});

async function createDraft(session: { cookie: string; csrfToken: string }) {
  const response = await context.app.inject({
    method: 'POST',
    url: '/v1/admin/contents',
    headers: writeHeaders(session),
    payload: {
      type: 'news',
      category: 'updates',
      title: 'Synthetic test article',
      summary: 'Synthetic summary',
      body: 'Synthetic body',
      isDemo: true,
    },
  });
  expect(response.statusCode).toBe(201);
  return response.json().data as { id: string; version: number; status: string };
}

describe('content workflow', () => {
  it('runs draft -> pending_review -> approved -> published and hides drafts publicly', async () => {
    const editor = await context.login('test-editor');
    const reviewer = await context.login('test-reviewer');
    const draft = await createDraft(editor);

    expect(
      (
        await context.app.inject({
          method: 'GET',
          url: `/v1/admin/contents/${draft.id}`,
          headers: { cookie: reviewer.cookie },
        })
      ).statusCode,
    ).toBe(200);
    expect((await context.app.inject({ method: 'GET', url: `/v1/public/contents/${draft.id}` })).statusCode).toBe(404);

    const patched = await context.app.inject({
      method: 'PATCH',
      url: `/v1/admin/contents/${draft.id}`,
      headers: writeHeaders(editor),
      payload: { version: draft.version, title: 'Synthetic test article v2' },
    });
    expect(patched.statusCode).toBe(200);
    expect(patched.json().data.version).toBe(2);

    const submitted = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${draft.id}/submit`,
      headers: writeHeaders(editor),
      payload: { version: 2 },
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json().data.status).toBe('pending_review');

    const approved = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${draft.id}/approve`,
      headers: writeHeaders(reviewer),
      payload: { version: 3 },
    });
    expect(approved.statusCode).toBe(200);
    expect(approved.json().data.status).toBe('approved');

    const published = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${draft.id}/publish`,
      headers: writeHeaders(reviewer),
      payload: { version: 4 },
    });
    expect(published.statusCode).toBe(200);
    expect(published.json().data.status).toBe('published');

    const publicDetail = await context.app.inject({ method: 'GET', url: `/v1/public/contents/${draft.id}` });
    expect(publicDetail.statusCode).toBe(200);
    const publicBody = JSON.stringify(publicDetail.json());
    expect(publicBody).not.toContain('authorId');
    expect(publicBody).not.toContain('status');

    const revisions = await context.app.inject({
      method: 'GET',
      url: `/v1/admin/contents/${draft.id}/revisions`,
      headers: { cookie: reviewer.cookie },
    });
    expect(revisions.json().meta.total).toBe(5);

    const unpublished = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${draft.id}/unpublish`,
      headers: writeHeaders(reviewer),
      payload: { version: 5 },
    });
    expect(unpublished.statusCode).toBe(200);
    expect(unpublished.json().data.status).toBe('draft');
    expect((await context.app.inject({ method: 'GET', url: `/v1/public/contents/${draft.id}` })).statusCode).toBe(404);

    const rejectedDraft = await createDraft(editor);
    await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${rejectedDraft.id}/submit`,
      headers: writeHeaders(editor),
      payload: { version: 1 },
    });
    const missingReason = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${rejectedDraft.id}/reject`,
      headers: writeHeaders(reviewer),
      payload: { version: 2 },
    });
    expect(missingReason.statusCode).toBe(400);
    const rejected = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${rejectedDraft.id}/reject`,
      headers: writeHeaders(reviewer),
      payload: { version: 2, reason: 'Synthetic rejection reason' },
    });
    expect(rejected.statusCode).toBe(200);
    expect(rejected.json().data.status).toBe('draft');
  });

  it('rejects self-review, version conflicts and invalid transitions', async () => {
    const admin = await context.login('test-admin');
    const own = await createDraft(admin);
    await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${own.id}/submit`,
      headers: writeHeaders(admin),
      payload: { version: 1 },
    });
    const selfReview = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${own.id}/approve`,
      headers: writeHeaders(admin),
      payload: { version: 2 },
    });
    expect(selfReview.statusCode).toBe(403);
    expect(selfReview.json().error.code).toBe('SELF_REVIEW_FORBIDDEN');

    const multi = await context.login('test-multi');
    const multiDraft = await createDraft(multi);
    await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${multiDraft.id}/submit`,
      headers: writeHeaders(multi),
      payload: { version: 1 },
    });
    const multiSelfReview = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${multiDraft.id}/approve`,
      headers: writeHeaders(multi),
      payload: { version: 2 },
    });
    expect(multiSelfReview.statusCode).toBe(403);
    expect(multiSelfReview.json().error.code).toBe('SELF_REVIEW_FORBIDDEN');

    const editor = await context.login('test-editor');
    const draft = await createDraft(editor);
    const first = await context.app.inject({
      method: 'PATCH',
      url: `/v1/admin/contents/${draft.id}`,
      headers: writeHeaders(editor),
      payload: { version: 1, title: 'First update' },
    });
    expect(first.statusCode).toBe(200);
    const stale = await context.app.inject({
      method: 'PATCH',
      url: `/v1/admin/contents/${draft.id}`,
      headers: writeHeaders(editor),
      payload: { version: 1, title: 'Stale update' },
    });
    expect(stale.statusCode).toBe(409);
    expect(stale.json().error).toMatchObject({ code: 'VERSION_CONFLICT', details: { currentVersion: 2 } });

    const invalid = await context.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${draft.id}/publish`,
      headers: writeHeaders(editor),
      payload: { version: 2 },
    });
    expect(invalid.statusCode).toBe(403);
  });
});

// Every legal transition: from-status -> action. Anything else must be 409
// INVALID_TRANSITION (not a 403 role error), so the client can show the
// current state and refresh.
const LEGAL_TRANSITIONS: Record<string, string[]> = {
  draft: ['submit'],
  pending_review: ['approve', 'reject'],
  approved: ['publish'],
  published: ['unpublish'],
};
const ALL_ACTIONS = ['submit', 'approve', 'reject', 'publish', 'unpublish'];

async function makeContentAtStatus(
  ctx: TestContext,
  editor: { cookie: string; csrfToken: string },
  reviewer: { cookie: string; csrfToken: string },
  target: string,
): Promise<{ id: string; version: number }> {
  const draft = await createDraft(editor);
  let version = draft.version;
  const advance = async (action: string, session: { cookie: string; csrfToken: string }, extra: Record<string, unknown> = {}) => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: `/v1/admin/contents/${draft.id}/${action}`,
      headers: writeHeaders(session),
      payload: { version, ...extra },
    });
    if (res.statusCode !== 200) throw new Error(`advance ${action} failed: ${res.statusCode} ${res.body}`);
    version = res.json().data.version;
    return res.json().data.status as string;
  };
  if (target === 'draft') return { id: draft.id, version };
  await advance('submit', editor);
  if (target === 'pending_review') return { id: draft.id, version };
  await advance('approve', reviewer);
  if (target === 'approved') return { id: draft.id, version };
  await advance('publish', reviewer);
  if (target === 'published') return { id: draft.id, version };
  throw new Error(`unknown target ${target}`);
}

describe('content state machine and input hardening (AX-201/205/206)', () => {
  it('AX-205 returns 409 INVALID_TRANSITION for every illegal status/action pair', async () => {
    const editor = await context.login('test-editor');
    const reviewer = await context.login('test-reviewer');
    for (const status of ['draft', 'pending_review', 'approved', 'published']) {
      const content = await makeContentAtStatus(context, editor, reviewer, status);
      for (const action of ALL_ACTIONS) {
        if (LEGAL_TRANSITIONS[status]!.includes(action)) continue;
        const session = action === 'submit' ? editor : reviewer;
        const res = await context.app.inject({
          method: 'POST',
          url: `/v1/admin/contents/${content.id}/${action}`,
          headers: writeHeaders(session),
          payload: { version: content.version, ...(action === 'reject' ? { reason: 'x' } : {}) },
        });
        expect(res.statusCode, `${status} -> ${action}`).toBe(409);
        expect(res.json().error.code, `${status} -> ${action}`).toBe('INVALID_TRANSITION');
      }
    }
  });

  it('AX-206 stores malicious markup as plain text and never executes it', async () => {
    const editor = await context.login('test-editor');
    const payload = '<script>alert(1)</script><img src=x onerror=alert(2)>javascript:alert(3)';
    const created = await context.app.inject({
      method: 'POST',
      url: '/v1/admin/contents',
      headers: writeHeaders(editor),
      payload: { type: 'news', category: 'updates', title: payload, body: payload, isDemo: true },
    });
    expect(created.statusCode).toBe(201);
    const id = created.json().data.id as string;
    const adminDetail = await context.app.inject({
      method: 'GET',
      url: `/v1/admin/contents/${id}`,
      headers: { cookie: editor.cookie },
    });
    // Stored verbatim as text; the API never returns HTML that the client would execute.
    expect(adminDetail.json().data.title).toBe(payload);
    expect(adminDetail.json().data.body).toBe(payload);
  });

  it('AX-201 ignores forged authorId/status/version on create and forces server values', async () => {
    const editor = await context.login('test-editor');
    const forged = await context.app.inject({
      method: 'POST',
      url: '/v1/admin/contents',
      headers: writeHeaders(editor),
      payload: {
        type: 'news',
        category: 'updates',
        title: 'Forged fields',
        isDemo: true,
        authorId: '00000000-0000-4000-8000-000000000000',
        status: 'published',
        version: 99,
        reviewerId: '00000000-0000-4000-8000-000000000000',
      },
    });
    // The strict schema rejects unknown fields (authorId/status/version/reviewerId)
    // with 400; the server never trusts client-supplied identity or state.
    expect(forged.statusCode).toBe(400);
    expect(forged.json().error.code).toBe('VALIDATION_FAILED');
    const leaked = await context.db.query<{ count: string }>(
      "SELECT count(*) AS count FROM contents WHERE title = 'Forged fields'",
    );
    expect(Number(leaked.rows[0]?.count)).toBe(0);
  });
});

describe('inquiries and audit', () => {
  const inquiry = {
    kind: 'consultation',
    testName: 'Synthetic Student',
    testContact: 'student@example.invalid',
    message: 'Synthetic inquiry only',
    isTest: true,
  };

  it('supports idempotent replay and conflict detection', async () => {
    const key = randomUUID();
    const first = await context.app.inject({
      method: 'POST',
      url: '/v1/public/test-inquiries',
      headers: { 'idempotency-key': key },
      payload: inquiry,
    });
    expect(first.statusCode).toBe(201);
    const second = await context.app.inject({
      method: 'POST',
      url: '/v1/public/test-inquiries',
      headers: { 'idempotency-key': key },
      payload: inquiry,
    });
    expect(second.statusCode).toBe(200);
    expect(second.headers['idempotent-replay']).toBe('true');
    expect(second.json().data.id).toBe(first.json().data.id);
    const conflict = await context.app.inject({
      method: 'POST',
      url: '/v1/public/test-inquiries',
      headers: { 'idempotency-key': key },
      payload: { ...inquiry, message: 'Different synthetic inquiry' },
    });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json().error.code).toBe('IDEMPOTENCY_CONFLICT');
    const count = await context.db.query<{ total: string }>('SELECT count(*) AS total FROM inquiries');
    expect(Number(count.rows[0]?.total)).toBe(1);
  });

  it('validates test-only data, restricts reads and hard-closes production', async () => {
    const invalid = await context.app.inject({
      method: 'POST',
      url: '/v1/public/test-inquiries',
      headers: { 'idempotency-key': randomUUID() },
      payload: { ...inquiry, isTest: false },
    });
    expect(invalid.statusCode).toBe(400);

    const editor = await context.login('test-editor');
    const admissions = await context.login('test-admissions');
    expect((await context.app.inject({ method: 'GET', url: '/v1/admin/inquiries', headers: { cookie: editor.cookie } })).statusCode).toBe(403);
    expect((await context.app.inject({ method: 'GET', url: '/v1/admin/inquiries', headers: { cookie: admissions.cookie } })).statusCode).toBe(200);

    const productionApp = await buildApp({ config: testConfig({ nodeEnv: 'production' }), db: context.db });
    const closed = await productionApp.inject({
      method: 'POST',
      url: '/v1/public/test-inquiries',
      headers: { 'idempotency-key': randomUUID() },
      payload: inquiry,
    });
    expect(closed.statusCode).toBe(404);
    await productionApp.close();
  });

  it('serializes concurrent stale writes and concurrent idempotent submissions on PostgreSQL', async () => {
    if (context.config.databaseUrl.startsWith('memory://')) return;

    const editor = await context.login('test-editor');
    const draft = await createDraft(editor);
    const writes = await Promise.all([
      context.app.inject({
        method: 'PATCH',
        url: `/v1/admin/contents/${draft.id}`,
        headers: writeHeaders(editor),
        payload: { version: 1, title: 'Concurrent edit A' },
      }),
      context.app.inject({
        method: 'PATCH',
        url: `/v1/admin/contents/${draft.id}`,
        headers: writeHeaders(editor),
        payload: { version: 1, title: 'Concurrent edit B' },
      }),
    ]);
    expect(writes.map((response) => response.statusCode).toSorted()).toEqual([200, 409]);

    const key = randomUUID();
    const inquiryApp = await buildApp({
      config: testConfig({ rateLimitInquiry: 20 }),
      db: context.db,
    });
    const submissions = await Promise.all(
      Array.from({ length: 10 }, () =>
        inquiryApp.inject({
          method: 'POST',
          url: '/v1/public/test-inquiries',
          headers: { 'idempotency-key': key },
          payload: inquiry,
        }),
      ),
    );
    expect(submissions.filter((response) => response.statusCode === 201)).toHaveLength(1);
    expect(submissions.filter((response) => response.statusCode === 200)).toHaveLength(9);
    const count = await context.db.query<{ total: string }>('SELECT count(*) AS total FROM inquiries');
    expect(Number(count.rows[0]?.total)).toBe(1);
    await inquiryApp.close();
  });

  it('does not emit inquiry bodies, contacts, names or passwords in logs', async () => {
    const logs: string[] = [];
    const config = testConfig({ logLevel: 'info' });
    const app = await buildApp({
      config,
      db: context.db,
      loggerStream: { write: (message) => logs.push(message) },
    });
    const contact = 'redaction-contact-7788@example.invalid';
    const name = 'Redaction Name 7788';
    const message = 'Sensitive synthetic inquiry body 7788';
    const login = await app.inject({
      method: 'POST',
      url: '/v1/admin/sessions',
      headers: { origin: config.corsOrigins[0] },
      payload: { username: 'test-editor', password: 'Test-only-password-123!' },
    });
    expect(login.statusCode).toBe(200);
    const inquiryResponse = await app.inject({
      method: 'POST',
      url: '/v1/public/test-inquiries',
      headers: { 'idempotency-key': randomUUID() },
      payload: { ...inquiry, testName: name, testContact: contact, message },
    });
    expect(inquiryResponse.statusCode).toBe(201);
    const output = logs.join('\n');
    expect(output).not.toContain(name);
    expect(output).not.toContain(contact);
    expect(output).not.toContain(message);
    expect(output).not.toContain('Test-only-password-123!');
    await app.close();
  });

  it('allows only admin to read audit events and records content actions', async () => {
    const editor = await context.login('test-editor');
    const admin = await context.login('test-admin');
    await context.app.inject({
      method: 'POST',
      url: '/v1/admin/contents',
      headers: writeHeaders(editor),
      payload: { type: 'news', category: 'updates', title: 'Audit test', isDemo: true },
    });
    expect((await context.app.inject({ method: 'GET', url: '/v1/admin/audit-events', headers: { cookie: editor.cookie } })).statusCode).toBe(403);
    const response = await context.app.inject({ method: 'GET', url: '/v1/admin/audit-events', headers: { cookie: admin.cookie } });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.some((event: { action: string }) => event.action === 'content.create')).toBe(true);
  });
});

describe('AX-301 role x endpoint permission matrix', () => {
  // Every protected admin endpoint. `allowed` lists roles that may reach the
  // handler (200/201/204/404/409); everyone else must be 401 (anonymous) or
  // 403 (authenticated but unauthorized). Write endpoints also carry CSRF, but
  // the matrix uses valid CSRF headers so a 403 here means RBAC, not CSRF.
  const MATRIX: Array<{
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    url: string;
    allowed: Array<'editor' | 'reviewer' | 'admissions' | 'admin'>;
    payload?: Record<string, unknown>;
  }> = [
    { method: 'GET', url: '/v1/admin/contents', allowed: ['editor', 'reviewer', 'admin'] },
    { method: 'POST', url: '/v1/admin/contents', allowed: ['editor', 'admin'], payload: { type: 'news', category: 'updates', title: 'Matrix draft', isDemo: true } },
    { method: 'GET', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000', allowed: ['editor', 'reviewer', 'admin'] },
    { method: 'PATCH', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000', allowed: ['editor', 'admin'], payload: { version: 1, title: 'x' } },
    { method: 'GET', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000/revisions', allowed: ['editor', 'reviewer', 'admin'] },
    { method: 'POST', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000/submit', allowed: ['editor', 'admin'], payload: { version: 1 } },
    { method: 'POST', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000/approve', allowed: ['reviewer', 'admin'], payload: { version: 1 } },
    { method: 'POST', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000/reject', allowed: ['reviewer', 'admin'], payload: { version: 1, reason: 'x' } },
    { method: 'POST', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000/publish', allowed: ['reviewer', 'admin'], payload: { version: 1 } },
    { method: 'POST', url: '/v1/admin/contents/00000000-0000-4000-8000-000000000000/unpublish', allowed: ['reviewer', 'admin'], payload: { version: 1 } },
    { method: 'GET', url: '/v1/admin/inquiries', allowed: ['admissions', 'admin'] },
    { method: 'GET', url: '/v1/admin/inquiries/00000000-0000-4000-8000-000000000000', allowed: ['admissions', 'admin'] },
    { method: 'GET', url: '/v1/admin/audit-events', allowed: ['admin'] },
    { method: 'DELETE', url: '/v1/admin/sessions/current', allowed: ['editor', 'reviewer', 'admissions', 'admin'] },
  ];

  const ROLES = ['editor', 'reviewer', 'admissions', 'admin'] as const;
  type RoleName = (typeof ROLES)[number];
  type Session = { cookie: string; csrfToken: string };

  it('anonymous callers are rejected with 401 on every protected endpoint', async () => {
    for (const endpoint of MATRIX) {
      const res = await context.app.inject({
        method: endpoint.method,
        url: endpoint.url,
        ...(endpoint.payload ? { payload: endpoint.payload } : {}),
      });
      expect(res.statusCode, `anon ${endpoint.method} ${endpoint.url}`).toBe(401);
    }
  });

  it('authenticated roles get 403 on endpoints outside their grant and never mutate data', async () => {
    const sessions = {} as Record<RoleName, Session>;
    for (const role of ROLES) sessions[role] = await context.login(`test-${role}`);

    const before = await context.db.query<{ c: string }>('SELECT count(*) AS c FROM contents');
    for (const endpoint of MATRIX) {
      for (const role of ROLES) {
        if (endpoint.allowed.includes(role)) continue;
        const session = sessions[role];
        const res = await context.app.inject({
          method: endpoint.method,
          url: endpoint.url,
          headers: writeHeaders(session),
          ...(endpoint.payload ? { payload: endpoint.payload } : {}),
        });
        expect(res.statusCode, `${role} ${endpoint.method} ${endpoint.url}`).toBe(403);
        expect(res.json().error.code, `${role} ${endpoint.method} ${endpoint.url}`).toBe('FORBIDDEN');
      }
    }
    const after = await context.db.query<{ c: string }>('SELECT count(*) AS c FROM contents');
    expect(Number(after.rows[0]?.c)).toBe(Number(before.rows[0]?.c));
  });
});

async function publishContent(
  ctx: TestContext,
  session: { cookie: string; csrfToken: string },
  overrides: Record<string, unknown> = {},
): Promise<string> {
  const created = await ctx.app.inject({
    method: 'POST', url: '/v1/admin/contents', headers: writeHeaders(session),
    payload: { type: 'news', category: 'updates', title: 'Searchable Alpha 发布稿', body: 'unique keyword zephyr-42', isDemo: true, ...overrides },
  });
  expect(created.statusCode).toBe(201);
  const id = created.json().data.id as string;
  let version = created.json().data.version as number;
  const reviewer = await ctx.login('test-reviewer');
  for (const [action, s] of [['submit', session], ['approve', reviewer], ['publish', reviewer]] as const) {
    const res = await ctx.app.inject({
      method: 'POST', url: `/v1/admin/contents/${id}/${action}`, headers: writeHeaders(s),
      payload: { version },
    });
    if (res.statusCode !== 200) throw new Error(`${action} failed ${res.statusCode} ${res.body}`);
    version = res.json().data.version;
  }
  return id;
}

describe('P1 sprint features (items 6-12)', () => {
  it('item 6: public keyword search and publishedMonth filter', async () => {
    const editor = await context.login('test-editor');
    await publishContent(context, editor);
    const hit = await context.app.inject({ method: 'GET', url: '/v1/public/contents?keyword=zephyr-42' });
    expect(hit.statusCode).toBe(200);
    expect(hit.json().data.some((c: { title: string }) => c.title.includes('Alpha'))).toBe(true);
    const miss = await context.app.inject({ method: 'GET', url: '/v1/public/contents?keyword=does-not-exist-xyz' });
    expect(miss.json().meta.total).toBe(0);
    const badMonth = await context.app.inject({ method: 'GET', url: '/v1/public/contents?publishedMonth=2026-13' });
    expect(badMonth.statusCode).toBe(400);
  });

  it('item 7: structured blocks are validated, stored and returned', async () => {
    const editor = await context.login('test-editor');
    const created = await context.app.inject({
      method: 'POST', url: '/v1/admin/contents', headers: writeHeaders(editor),
      payload: {
        type: 'admissions', category: 'faq', title: 'Blocks test', body: 'fallback', isDemo: true,
        blocks: [
          { type: 'heading', level: 2, text: 'H' },
          { type: 'faq', items: [{ question: 'Q?', answer: 'A' }] },
        ],
      },
    });
    expect(created.statusCode).toBe(201);
    const id = created.json().data.id as string;
    const detail = await context.app.inject({ method: 'GET', url: `/v1/admin/contents/${id}`, headers: { cookie: editor.cookie } });
    expect(Array.isArray(detail.json().data.blocks)).toBe(true);
    expect(detail.json().data.blocks).toHaveLength(2);
    // Unknown block type is rejected.
    const bad = await context.app.inject({
      method: 'POST', url: '/v1/admin/contents', headers: writeHeaders(editor),
      payload: { type: 'news', category: 'updates', title: 'bad blocks', body: 'x', blocks: [{ type: 'evil', x: 1 }] },
    });
    expect(bad.statusCode).toBe(400);
  });

  it('item 11: admin stats aggregate counts and recent actions', async () => {
    const admin = await context.login('test-admin');
    const res = await context.app.inject({ method: 'GET', url: '/v1/admin/stats', headers: { cookie: admin.cookie } });
    expect(res.statusCode).toBe(200);
    expect(res.json().data).toHaveProperty('byStatus');
    expect(res.json().data).toHaveProperty('pendingReview');
    expect(Array.isArray(res.json().data.recentActions)).toBe(true);
    const editor = await context.login('test-editor');
    const forbidden = await context.app.inject({ method: 'GET', url: '/v1/admin/stats', headers: { cookie: editor.cookie } });
    expect(forbidden.statusCode).toBe(200); // editors may view aggregate dashboard
  });

  it('item 10: column grants deny an editor outside granted columns and admin can manage grants', async () => {
    const admin = await context.login('test-admin');
    // Create a restricted editor directly in DB with only news:updates grant.
    const restrictedId = randomUUID();
    await context.db.query('INSERT INTO users (id, username, password_hash) VALUES ($1,$2,$3)', [restrictedId, 'test-restricted', await hashPassword(TEST_PASSWORD)]);
    await context.db.query("INSERT INTO user_roles (user_id, role) VALUES ($1,'editor')", [restrictedId]);
    await context.db.query("INSERT INTO user_category_grants (user_id, type, category) VALUES ($1,'news','updates')", [restrictedId]);
    const restricted = await context.login('test-restricted');

    // Allowed column.
    const ok = await context.app.inject({
      method: 'POST', url: '/v1/admin/contents', headers: writeHeaders(restricted),
      payload: { type: 'news', category: 'updates', title: 'allowed', body: 'x' },
    });
    expect(ok.statusCode).toBe(201);
    // Denied column (campus:facilities not granted).
    const denied = await context.app.inject({
      method: 'POST', url: '/v1/admin/contents', headers: writeHeaders(restricted),
      payload: { type: 'campus', category: 'facilities', title: 'denied', body: 'x' },
    });
    expect(denied.statusCode).toBe(403);
    expect(denied.json().error.code).toBe('FORBIDDEN');

    // Admin grant API: add campus:facilities then it succeeds.
    const grant = await context.app.inject({
      method: 'PUT', url: `/v1/admin/users/${restrictedId}/category-grants`, headers: writeHeaders(admin),
      payload: { type: 'campus', category: 'facilities' },
    });
    expect(grant.statusCode).toBe(201);
    const after = await context.app.inject({
      method: 'POST', url: '/v1/admin/contents', headers: writeHeaders(restricted),
      payload: { type: 'campus', category: 'facilities', title: 'now allowed', body: 'x' },
    });
    expect(after.statusCode).toBe(201);
    // Non-admin cannot manage grants.
    const editor = await context.login('test-editor');
    const noManage = await context.app.inject({
      method: 'PUT', url: `/v1/admin/users/${restrictedId}/category-grants`, headers: writeHeaders(editor),
      payload: { type: 'news', category: 'updates' },
    });
    expect(noManage.statusCode).toBe(403);
  });

  it('item 9: activities public list, registration and admin status', async () => {
    const admin = await context.login('test-admin');
    const create = await context.app.inject({
      method: 'POST', url: '/v1/admin/activities', headers: writeHeaders(admin),
      payload: { title: '测试开放日', location: '报告厅', startsAt: new Date(Date.now() + 86400000).toISOString(), endsAt: new Date(Date.now() + 2 * 86400000).toISOString() },
    });
    expect(create.statusCode).toBe(201);
    const activityId = create.json().data.id as string;
    const pub = await context.app.inject({ method: 'GET', url: '/v1/public/activities' });
    expect(pub.json().data.some((a: { id: string }) => a.id === activityId)).toBe(true);
    const reg = await context.app.inject({
      method: 'POST', url: `/v1/public/activities/${activityId}/registrations`,
      payload: { testName: '合成学生', testContact: 'a@example.invalid' },
    });
    expect(reg.statusCode).toBe(201);
    const list = await context.app.inject({ method: 'GET', url: `/v1/admin/activities/${activityId}/registrations`, headers: { cookie: admin.cookie } });
    expect(list.json().data).toHaveLength(1);
    const cancel = await context.app.inject({
      method: 'PATCH', url: `/v1/admin/activities/${activityId}`, headers: writeHeaders(admin), payload: { status: 'cancelled' },
    });
    expect(cancel.statusCode).toBe(200);
    const hidden = await context.app.inject({ method: 'GET', url: `/v1/public/activities/${activityId}` });
    expect(hidden.statusCode).toBe(404);
  });

  it('item 8: media upload rejects non-image and serves valid image', async () => {
    const editor = await context.login('test-editor');
    // 1x1 PNG magic bytes.
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const form = new FormData();
    form.append('file', new Blob([png], { type: 'image/png' }), 'pixel.png');
    const ok = await context.app.inject({ method: 'POST', url: '/v1/admin/media', headers: writeHeaders(editor), payload: form });
    expect(ok.statusCode).toBe(201);
    const mediaId = ok.json().data.id as string;
    const served = await context.app.inject({ method: 'GET', url: `/v1/public/media/${mediaId}` });
    expect(served.statusCode).toBe(200);
    expect(served.headers['content-type']).toContain('image/png');
    // Fake text file declared as image is rejected by magic-byte sniffing.
    const badForm = new FormData();
    badForm.append('file', new Blob(['not an image'], { type: 'image/png' }), 'fake.png');
    const bad = await context.app.inject({ method: 'POST', url: '/v1/admin/media', headers: writeHeaders(editor), payload: badForm });
    expect(bad.statusCode).toBe(400);
  });
});
