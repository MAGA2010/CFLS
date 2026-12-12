import { request, requestData, type PaginationMeta } from './client'
import type {
  AdminContent,
  AuditEvent,
  AuditListQuery,
  ContentCreateBody,
  ContentListQuery,
  ContentPatchBody,
  Inquiry,
  InquiryListQuery,
  LoginResult,
  Revision,
  SessionUser,
} from './types'

export type ContentAction = 'submit' | 'approve' | 'reject' | 'publish' | 'unpublish'

export interface Paged<T> {
  items: T[]
  meta: PaginationMeta
}

const EMPTY_META: PaginationMeta = { page: 1, pageSize: 20, total: 0 }

function page<T>(envelope: { data: T[]; meta?: PaginationMeta }): Paged<T> {
  return { items: envelope.data, meta: envelope.meta ?? EMPTY_META }
}

/* ---------- Auth ---------- */

export function login(username: string, password: string): Promise<LoginResult> {
  return requestData<LoginResult>('/v1/admin/sessions', { method: 'POST', body: { username, password } })
}

export function me(): Promise<SessionUser> {
  return requestData<SessionUser>('/v1/admin/me')
}

export function logout(): Promise<void> {
  return requestData<void>('/v1/admin/sessions/current', { method: 'DELETE' })
}

/* ---------- Contents ---------- */

export async function listContents(query: ContentListQuery = {}): Promise<Paged<AdminContent>> {
  const envelope = await request<AdminContent[]>('/v1/admin/contents', { query: { ...query } })
  return page(envelope)
}

export function getContent(id: string): Promise<AdminContent> {
  return requestData<AdminContent>(`/v1/admin/contents/${id}`)
}

export function createContent(body: ContentCreateBody): Promise<AdminContent> {
  return requestData<AdminContent>('/v1/admin/contents', { method: 'POST', body })
}

export function updateContent(id: string, body: ContentPatchBody): Promise<AdminContent> {
  return requestData<AdminContent>(`/v1/admin/contents/${id}`, { method: 'PATCH', body })
}

export async function listRevisions(id: string, query: { page?: number; pageSize?: number } = {}): Promise<Paged<Revision>> {
  const envelope = await request<Revision[]>(`/v1/admin/contents/${id}/revisions`, { query: { ...query } })
  return page(envelope)
}

export function runContentAction(
  id: string,
  action: ContentAction,
  body: { version: number; reason?: string },
): Promise<AdminContent> {
  return requestData<AdminContent>(`/v1/admin/contents/${id}/${action}`, { method: 'POST', body })
}

/* ---------- Inquiries ---------- */

export async function listInquiries(query: InquiryListQuery = {}): Promise<Paged<Inquiry>> {
  const envelope = await request<Inquiry[]>('/v1/admin/inquiries', { query: { ...query } })
  return page(envelope)
}

export function getInquiry(id: string): Promise<Inquiry> {
  return requestData<Inquiry>(`/v1/admin/inquiries/${id}`)
}

/* ---------- Audit ---------- */

export async function listAuditEvents(query: AuditListQuery = {}): Promise<Paged<AuditEvent>> {
  const envelope = await request<AuditEvent[]>('/v1/admin/audit-events', { query: { ...query } })
  return page(envelope)
}
