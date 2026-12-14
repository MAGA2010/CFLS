/**
 * End-to-end harness: a real API process-in-a-test plus a browser-shaped fetch.
 *
 * What is real here: the Fastify app, its routes, RBAC, CSRF double-submit,
 * the review state machine, the PGlite database with the real migrations, the
 * real HTTP stack over loopback, the real Vue app, the real router guards and
 * the real request client.
 *
 * What is simulated: the browser's cookie store. jsdom has no cookie jar for
 * `fetch`, and Node's fetch ignores `credentials: 'include'`, so this module
 * keeps the jar and replays cookies exactly like a browser would. The CSRF
 * cookie is not HttpOnly by design, so it is also mirrored into
 * `document.cookie` when a test needs to simulate a page reload.
 */

import { randomUUID } from 'node:crypto'
import { buildApp } from '../../../api/src/app.js'
import type { AppConfig } from '../../../api/src/config.js'
import { TYPE_CATEGORY_PAIRS } from '../../../api/src/constants.js'
import { createDatabase, type Database } from '../../../api/src/db.js'
import { runMigrations } from '../../../api/src/migrate.js'
import { hashPassword } from '../../../api/src/security.js'

/** The origin the browser is pretending to be. Must match the API CORS config. */
export const E2E_ORIGIN = 'http://127.0.0.1:5173'
export const E2E_PASSWORD = 'E2e-only-password-123!'

export const E2E_USERS = {
  editor: 'e2e-editor',
  reviewer: 'e2e-reviewer',
  admissions: 'e2e-admissions',
  admin: 'e2e-admin',
} as const

export interface E2eServer {
  url: string
  db: Database
  close: () => Promise<void>
}

function e2eConfig(port: number): AppConfig {
  return {
    nodeEnv: 'local',
    port,
    databaseUrl: 'memory://',
    sessionSecret: 'e2e-session-secret-at-least-32-bytes',
    corsOrigins: [E2E_ORIGIN],
    inquiryEnabled: true,
    autoMigrate: false,
    sessionIdleTtlMin: 120,
    sessionAbsoluteTtlMin: 720,
    // The flow logs in and out several times; keep the limiter out of the way
    // so a failure means a real bug rather than a throttled test.
    rateLimitLogin: 100,
    rateLimitApi: 1000,
    rateLimitInquiry: 100,
    trustRequestId: false,
    inquiryIdempotencyTtlH: 24,
    logLevel: 'silent',
  }
}

/** Boots the real API on loopback with the real migrations and known accounts. */
export async function startApi(): Promise<E2eServer> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3411'
  const port = Number(new URL(baseUrl).port)
  const config = e2eConfig(port)

  const db = await createDatabase(config.databaseUrl)
  await runMigrations(db)

  const passwordHash = await hashPassword(E2E_PASSWORD)
  const roles: Array<[string, string[]]> = [
    [E2E_USERS.editor, ['editor']],
    [E2E_USERS.reviewer, ['reviewer']],
    [E2E_USERS.admissions, ['admissions']],
    [E2E_USERS.admin, ['admin']],
  ]
  const editorIdByUsername = new Map<string, string>()
  for (const [username, assigned] of roles) {
    const id = randomUUID()
    await db.query('INSERT INTO users (id, username, password_hash) VALUES ($1,$2,$3)', [
      id,
      username,
      passwordHash,
    ])
    for (const role of assigned) {
      await db.query('INSERT INTO user_roles (user_id, role) VALUES ($1,$2)', [id, role])
    }
    if (username === E2E_USERS.editor) editorIdByUsername.set(username, id)
  }

  // The e2e suite exercises the real UI draft/submit flow across columns; the
  // column-level authorization itself is covered by the API unit tests
  // (item 10), so grant the e2e editor every valid type:category pair to keep
  // the UI flow focused on rendering and state transitions.
  const editorId = editorIdByUsername.get(E2E_USERS.editor)
  if (editorId) {
    for (const [type, category] of TYPE_CATEGORY_PAIRS) {
      await db.query(
        'INSERT INTO user_category_grants (user_id, type, category) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
        [editorId, type, category],
      )
    }
  }

  const app = await buildApp({ config, db, dummyPasswordHash: passwordHash })
  await app.listen({ host: '127.0.0.1', port })

  return {
    url: baseUrl,
    db,
    close: async () => {
      await app.close()
      await db.close()
    },
  }
}

export interface BrowserFetch {
  jar: Map<string, string>
  /** Copies the readable CSRF cookie into `document.cookie`, like a reload does. */
  mirrorReadableCookies: () => void
  restore: () => void
}

function serializeJar(jar: Map<string, string>): string {
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ')
}

function applySetCookies(jar: Map<string, string>, response: Response): void {
  const list = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : []
  for (const raw of list) {
    const [pair = ''] = raw.split(';')
    const index = pair.indexOf('=')
    if (index <= 0) continue
    const name = pair.slice(0, index).trim()
    const value = pair.slice(index + 1).trim()
    if (!value || /max-age=0\b/i.test(raw) || /expires=thu, 01 jan 1970/i.test(raw)) jar.delete(name)
    else jar.set(name, value)
  }
}

/**
 * Wraps `fetch` with a cookie jar and the browser's `Origin` header.
 *
 * Without the `Origin` header the API rejects every write with `CSRF_INVALID`,
 * which is exactly the failure a real browser would hit from the wrong host.
 */
export function installBrowserFetch(): BrowserFetch {
  const original = globalThis.fetch
  const jar = new Map<string, string>()

  const patched = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(init.headers)
    headers.set('origin', E2E_ORIGIN)
    if (jar.size > 0) headers.set('cookie', serializeJar(jar))
    const response = await original(input, { ...init, headers })
    applySetCookies(jar, response)
    return response
  }

  globalThis.fetch = patched as typeof fetch

  return {
    jar,
    mirrorReadableCookies: () => {
      const csrf = jar.get('cfls_csrf')
      if (csrf) document.cookie = `cfls_csrf=${csrf}; path=/`
    },
    restore: () => {
      globalThis.fetch = original
    },
  }
}
