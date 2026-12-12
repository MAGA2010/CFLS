import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '@/api'
import { ApiError } from '@/api/client'
import { useSessionStore } from '@/stores/session'

vi.mock('@/api', () => ({
  login: vi.fn(),
  me: vi.fn(),
  logout: vi.fn(),
  listContents: vi.fn(),
  getContent: vi.fn(),
  createContent: vi.fn(),
  updateContent: vi.fn(),
  listRevisions: vi.fn(),
  runContentAction: vi.fn(),
  listInquiries: vi.fn(),
  getInquiry: vi.fn(),
  listAuditEvents: vi.fn(),
}))

const mocked = vi.mocked(api)

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('session store', () => {
  it('starts unknown and restores an existing session', async () => {
    mocked.me.mockResolvedValue({ id: 'u1', username: 'demo-admin', roles: ['admin'], environment: 'local' })
    const session = useSessionStore()

    expect(session.status).toBe('unknown')
    await session.restore()

    expect(session.status).toBe('authenticated')
    expect(session.isAuthenticated).toBe(true)
    expect(session.canReadAudit).toBe(true)
    expect(session.canReadInquiries).toBe(true)
    expect(session.primaryRole).toBe('admin')
  })

  it('falls back to guest when the session probe fails', async () => {
    mocked.me.mockRejectedValue(new ApiError('UNAUTHENTICATED', 401, 'no'))
    const session = useSessionStore()

    await session.restore()

    expect(session.status).toBe('guest')
    expect(session.user).toBeNull()
    expect(session.isAuthenticated).toBe(false)
  })

  it('does not call the API twice for concurrent restores', async () => {
    mocked.me.mockResolvedValue({ id: 'u1', username: 'demo-editor', roles: ['editor'], environment: 'local' })
    const session = useSessionStore()

    await Promise.all([session.restore(), session.restore()])

    expect(mocked.me).toHaveBeenCalledTimes(1)
  })

  it('stores the identity after login and exposes role helpers', async () => {
    mocked.login.mockResolvedValue({
      id: 'u2',
      username: 'demo-reviewer',
      roles: ['reviewer'],
      environment: 'staging',
      csrfToken: 'csrf-1',
    })
    const session = useSessionStore()

    await session.login('demo-reviewer', 'secret')

    expect(mocked.login).toHaveBeenCalledWith('demo-reviewer', 'secret')
    expect(session.status).toBe('authenticated')
    expect(session.hasRole('reviewer')).toBe(true)
    expect(session.hasRole('admin')).toBe(false)
    expect(session.canReadContent).toBe(true)
    expect(session.canCreateContent).toBe(false)
    expect(session.canReadInquiries).toBe(false)
    expect(session.environment).toBe('staging')
  })

  it('clears identity on logout even if the request fails', async () => {
    mocked.login.mockResolvedValue({
      id: 'u3',
      username: 'demo-admin',
      roles: ['admin'],
      environment: 'local',
      csrfToken: 'csrf-2',
    })
    mocked.logout.mockRejectedValue(new ApiError('INTERNAL_ERROR', 500, 'boom'))
    const session = useSessionStore()

    await session.login('demo-admin', 'secret')
    await expect(session.logout()).rejects.toBeInstanceOf(ApiError)

    expect(session.status).toBe('guest')
    expect(session.user).toBeNull()
  })
})
