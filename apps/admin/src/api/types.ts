import type { components } from './generated'

/**
 * Application-facing types.
 *
 * Enums come straight from the generated contract, so any contract change that
 * adds a status, type or role fails typecheck here. Entity shapes are declared
 * explicitly because contract v1 differs from the running API in two places,
 * both recorded in docs/后台操作手册.md (遗留与契约缺口):
 *
 * 1. `AdminContent.publishedAt` is `null` for anything not published, while the
 *    contract marks it as a required string.
 * 2. `AdminContent` exposes only `authorId` / `reviewerId` (UUIDs); there is no
 *    user directory endpoint, so the UI cannot resolve display names.
 */
export type ContentType = components['schemas']['ContentType']
export type ContentStatus = components['schemas']['ContentStatus']
export type Role = components['schemas']['Role']
export type Environment = 'local' | 'staging' | 'production'
export type InquiryKind = 'consultation' | 'visit'
export type InquiryStatus = 'new' | 'viewed'
export type AuditResult = 'success' | 'failure' | 'denied'

export interface AdminContent {
  id: string
  type: ContentType
  category: string
  title: string
  summary: string | null
  body: string
  publishedAt: string | null
  isDemo: boolean
  status: ContentStatus
  version: number
  authorId: string
  reviewerId: string | null
  updatedAt: string
}

export interface SessionUser {
  id: string
  username: string
  roles: Role[]
  environment: Environment
}

export interface LoginResult extends SessionUser {
  csrfToken: string
}

export interface ContentCreateBody {
  type: ContentType
  category: string
  title: string
  summary?: string
  body?: string
  isDemo: boolean
}

export interface ContentPatchBody {
  type?: ContentType
  category?: string
  title?: string
  summary?: string | null
  body?: string
  isDemo?: boolean
  version: number
}

export interface RevisionSnapshot {
  id?: string
  type?: ContentType
  category?: string
  title?: string
  summary?: string | null
  body?: string
  status?: ContentStatus
  version?: number
  authorId?: string
  reviewerId?: string | null
  publishedAt?: string | null
  isDemo?: boolean
  rejectionReason?: string
}

export interface Revision {
  id: string
  version: number
  snapshot: RevisionSnapshot
  actorId: string
  createdAt: string
}

export interface Inquiry {
  id: string
  kind: InquiryKind
  testName: string
  testContact: string
  message: string | null
  status: InquiryStatus
  isTest: boolean
  createdAt: string
}

export interface AuditEvent {
  id: string
  actorId: string | null
  action: string
  targetType: string
  targetId: string | null
  requestId: string
  result: AuditResult
  createdAt: string
}

export interface PageQuery {
  page?: number
  pageSize?: number
}

export interface ContentListQuery extends PageQuery {
  type?: ContentType
  category?: string
  status?: ContentStatus
}

export interface InquiryListQuery extends PageQuery {
  kind?: InquiryKind
  from?: string
  to?: string
}

export interface AuditListQuery extends PageQuery {
  action?: string
  from?: string
  to?: string
}
