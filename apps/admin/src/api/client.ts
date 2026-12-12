/**
 * The single HTTP exit for the admin console.
 *
 * Rules taken from docs/系统架构与数据契约.md and README "浏览器后台接入约定":
 * - always `credentials: 'include'` (HttpOnly session cookie)
 * - writes carry `X-CSRF-Token`; the value comes from the login response or,
 *   after a reload, from the first segment of the readable `cfls_csrf` cookie
 * - responses are unwrapped from `{ data, meta?, requestId }`
 * - failures become `ApiError` and are dispatched by `error.code`, never by message text
 * - 15s timeout, no automatic retry (a retried write could duplicate a transition)
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '')

const TIMEOUT_MS = 15_000
const CSRF_COOKIE = 'cfls_csrf'

export interface PaginationMeta {
  page: number
  pageSize: number
  total: number
}

export interface FieldIssue {
  path: string
  message: string
}

export class ApiError extends Error {
  readonly code: string
  readonly httpStatus: number
  readonly details?: unknown
  readonly requestId?: string

  constructor(code: string, httpStatus: number, message: string, details?: unknown, requestId?: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.httpStatus = httpStatus
    this.details = details
    this.requestId = requestId
  }
}

/** Field-level issues from `VALIDATION_FAILED` details, or an empty map. */
export function fieldIssues(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return {}
  const result: Record<string, string> = {}
  for (const item of error.details) {
    if (!item || typeof item !== 'object') continue
    const issue = item as Partial<FieldIssue>
    if (typeof issue.path === 'string' && typeof issue.message === 'string') {
      result[issue.path] = issue.message
    }
  }
  return result
}

let csrfToken = ''
let unauthorizedHandler: (() => void) | null = null

export function setCsrfToken(token: string): void {
  csrfToken = token
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const prefix = `${name}=`
  for (const part of document.cookie.split(';')) {
    const entry = part.trim()
    if (entry.startsWith(prefix)) return decodeURIComponent(entry.slice(prefix.length))
  }
  return null
}

/**
 * The CSRF cookie is `<token>.<hmac>`; only the first segment goes in the header.
 * The cookie survives a page reload, the in-memory token does not.
 */
export function currentCsrfToken(): string {
  const signed = readCookie(CSRF_COOKIE)
  if (signed) {
    const [token] = signed.split('.')
    if (token) return token
  }
  return csrfToken
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined | null>
  signal?: AbortSignal
}

export interface Envelope<T> {
  data: T
  meta?: PaginationMeta
  requestId?: string
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(`${API_BASE_URL}${path}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<Envelope<T>> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = { accept: 'application/json' }
  if (method !== 'GET') {
    headers['x-csrf-token'] = currentCsrfToken()
  }
  if (options.body !== undefined) headers['content-type'] = 'application/json'

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  const abort = () => controller.abort()
  options.signal?.addEventListener('abort', abort)

  let response: Response
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      credentials: 'include',
      signal: controller.signal,
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new ApiError(
      'NETWORK_ERROR',
      0,
      controller.signal.aborted ? '请求超时，请稍后重试' : '无法连接服务，请确认后端是否已启动',
    )
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', abort)
  }

  if (response.status === 204) {
    return { data: undefined as T }
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const envelope = payload as
      | { error?: { code?: string; message?: string; details?: unknown }; requestId?: string }
      | null
    const apiError = new ApiError(
      envelope?.error?.code ?? `HTTP_${response.status}`,
      response.status,
      envelope?.error?.message ?? `请求失败（HTTP ${response.status}）`,
      envelope?.error?.details,
      envelope?.requestId,
    )
    if (response.status === 401 && apiError.code === 'UNAUTHENTICATED') {
      unauthorizedHandler?.()
    }
    throw apiError
  }

  return (payload ?? { data: undefined }) as Envelope<T>
}

/** Convenience wrapper that returns `data` only. */
export async function requestData<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await request<T>(path, options)).data
}
