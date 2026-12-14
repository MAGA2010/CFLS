import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import type { AppConfig } from '../src/config.js';
import { createDatabase, type Database } from '../src/db.js';
import { runMigrations } from '../src/migrate.js';
import { hashPassword } from '../src/security.js';
import { TYPE_CATEGORY_PAIRS } from '../src/constants.js';

export const TEST_PASSWORD = 'Test-only-password-123!';

export interface TestContext {
  app: FastifyInstance;
  db: Database;
  config: AppConfig;
  close: () => Promise<void>;
  login: (username: string) => Promise<{ cookie: string; csrfToken: string }>;
}

export function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    nodeEnv: 'local',
    port: 3000,
    databaseUrl: process.env.TEST_DATABASE_URL ?? 'memory://',
    sessionSecret: 'test-session-secret-at-least-32-bytes',
    corsOrigins: ['http://127.0.0.1:5173', 'http://127.0.0.1:5174'],
    inquiryEnabled: true,
    autoMigrate: false,
    sessionIdleTtlMin: 120,
    sessionAbsoluteTtlMin: 720,
    rateLimitLogin: 5,
    rateLimitApi: 120,
    rateLimitInquiry: 5,
    trustRequestId: false,
    inquiryIdempotencyTtlH: 24,
    logLevel: 'silent',
    ...overrides,
  };
}

export async function createTestContext(overrides: Partial<AppConfig> = {}): Promise<TestContext> {
  const config = testConfig(overrides);
  const db = await createDatabase(config.databaseUrl);
  await runMigrations(db);
  await db.exec(`TRUNCATE idempotency_keys, inquiries, audit_events, content_revisions, contents, sessions, user_roles, users CASCADE`);
  const passwordHash = await hashPassword(TEST_PASSWORD);
  const roles = ['editor', 'reviewer', 'admissions', 'admin'] as const;
  for (const role of roles) {
    const id = randomUUID();
    await db.query('INSERT INTO users (id, username, password_hash) VALUES ($1,$2,$3)', [
      id,
      `test-${role}`,
      passwordHash,
    ]);
    await db.query('INSERT INTO user_roles (user_id, role) VALUES ($1,$2)', [id, role]);
  }
  const multiId = randomUUID();
  await db.query('INSERT INTO users (id, username, password_hash) VALUES ($1,$2,$3)', [
    multiId,
    'test-multi',
    passwordHash,
  ]);
  await db.query("INSERT INTO user_roles (user_id, role) VALUES ($1,'editor'), ($1,'reviewer')", [multiId]);

  // Test editors are granted every column by default so the existing workflow
  // tests exercise the happy path. A dedicated column-grant test creates a
  // restricted editor to verify denial.
  const editorId = await db.query<{ id: string }>('SELECT id FROM users WHERE username = $1', ['test-editor']);
  const editorUserId = editorId.rows[0]!.id;
  const grantRows = TYPE_CATEGORY_PAIRS.map((_, i) => `($1,$${i * 2 + 2},$${i * 2 + 3})`).join(',');
  const grantParams: unknown[] = [editorUserId];
  for (const [type, category] of TYPE_CATEGORY_PAIRS) {
    grantParams.push(type, category);
  }
  await db.query(
    `INSERT INTO user_category_grants (user_id, type, category) VALUES ${grantRows} ON CONFLICT DO NOTHING`,
    grantParams,
  );

  const app = await buildApp({ config, db, dummyPasswordHash: passwordHash });
  const login = async (username: string) => {
    const response = await app.inject({
      method: 'POST',
      url: '/v1/admin/sessions',
      headers: { origin: config.corsOrigins[0] },
      payload: { username, password: TEST_PASSWORD },
    });
    if (response.statusCode !== 200) throw new Error(`Login failed: ${response.statusCode} ${response.body}`);
    const session = response.cookies.find((cookie) => cookie.name === 'cfls_session');
    const csrf = response.cookies.find((cookie) => cookie.name === 'cfls_csrf');
    const body = response.json() as { data: { csrfToken: string } };
    if (!session || !csrf) throw new Error('Login cookies missing');
    return {
      cookie: `cfls_session=${session.value}; cfls_csrf=${csrf.value}`,
      csrfToken: body.data.csrfToken,
    };
  };
  return {
    app,
    db,
    config,
    login,
    close: async () => {
      await app.close();
      await db.close();
    },
  };
}

export function writeHeaders(session: { cookie: string; csrfToken: string }): Record<string, string> {
  return { cookie: session.cookie, 'x-csrf-token': session.csrfToken };
}
