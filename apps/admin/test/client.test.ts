import { describe, expect, it, vi } from 'vitest'
import { ApiError, fieldIssues, request, setUnauthorizedHandler } from '@/api/client'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

/** Each call needs a fresh Response: a body can only be read once. */
function respondWith(body: unknown, status = 200) {
  return vi.fn(() => Promise.resolve(jsonResponse(body, status)))
}

describe('request', () => {
  it('unwraps the data envelope and keeps meta', async () => {
    const fetchMock = respondWith({
      data: [{ id: 'a' }],
      meta: { page: 1, pageSize: 20, total: 1 },
      requestId: 'r1',
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await request<Array<{ id: string }>>('/v1/admin/contents')

    expect(result.data).toEqual([{ id: 'a' }])
    expect(result.meta?.total).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://127.0.0.1:3000/v1/admin/contents')
    expect(init.credentials).toBe('include')
  })

  it('sends the CSRF header on writes only', async () => {
    document.cookie = 'cfls_csrf=token-123.signature'
    const fetchMock = respondWith({ data: {} })
    vi.stubGlobal('fetch', fetchMock)

    await request('/v1/admin/contents', { method: 'POST', body: { title: 'x' } })
    await request('/v1/admin/contents')

    const writeCall = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const readCall = fetchMock.mock.calls[1] as unknown as [string, RequestInit]
    const writeHeaders = writeCall[1].headers as Record<string, string>
    const readHeaders = readCall[1].headers as Record<string, string>
    expect(writeHeaders['x-csrf-token']).toBe('token-123')
    expect(readHeaders['x-csrf-token']).toBeUndefined()
  })

  it('drops empty query values and serialises the rest', async () => {
    const fetchMock = respondWith({ data: [] })
    vi.stubGlobal('fetch', fetchMock)

    await request('/v1/admin/contents', { query: { type: 'news', status: '', page: 2 } })

    const [url] = fetchMock.mock.calls[0] as unknown as [string]
    expect(url).toContain('type=news')
    expect(url).toContain('page=2')
    expect(url).not.toContain('status=')
  })

  it('returns undefined data for 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))))
    const result = await request<void>('/v1/admin/sessions/current', { method: 'DELETE' })
    expect(result.data).toBeUndefined()
  })

  it('maps an error envelope to ApiError with code, details and requestId', async () => {
    vi.stubGlobal(
      'fetch',
      respondWith(
        {
          error: { code: 'VERSION_CONFLICT', message: 'conflict', details: { currentVersion: 7 } },
          requestId: 'req-9',
        },
        409,
      ),
    )

    await expect(request('/v1/admin/contents/1', { method: 'PATCH', body: {} })).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
      httpStatus: 409,
      requestId: 'req-9',
      details: { currentVersion: 7 },
    })
  })

  it('notifies the unauthorized handler only for UNAUTHENTICATED', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    vi.stubGlobal('fetch', respondWith({ error: { code: 'UNAUTHENTICATED', message: 'no' } }, 401))

    await expect(request('/v1/admin/me')).rejects.toBeInstanceOf(ApiError)
    expect(handler).toHaveBeenCalledTimes(1)

    vi.stubGlobal('fetch', respondWith({ error: { code: 'AUTH_FAILED', message: 'no' } }, 401))
    await expect(request('/v1/admin/sessions', { method: 'POST', body: {} })).rejects.toBeInstanceOf(ApiError)
    expect(handler).toHaveBeenCalledTimes(1)

    setUnauthorizedHandler(null)
  })

  it('reports network failures as NETWORK_ERROR instead of throwing raw errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed to fetch')))
    await expect(request('/v1/admin/me')).rejects.toMatchObject({ code: 'NETWORK_ERROR', httpStatus: 0 })
  })
})

describe('fieldIssues', () => {
  it('turns Zod-style details into a path map', () => {
    const error = new ApiError('VALIDATION_FAILED', 400, 'bad', [
      { path: 'title', message: 'too short' },
      { path: 'body', message: 'required' },
    ])
    expect(fieldIssues(error)).toEqual({ title: 'too short', body: 'required' })
  })

  it('returns an empty map for non-validation errors', () => {
    expect(fieldIssues(new ApiError('FORBIDDEN', 403, 'no'))).toEqual({})
    expect(fieldIssues(new Error('x'))).toEqual({})
  })
})
