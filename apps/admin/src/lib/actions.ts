import type { ContentStatus, Role } from '@/api/types'

export type ContentAction = 'submit' | 'approve' | 'reject' | 'publish' | 'unpublish'

export interface ActionContext {
  status: ContentStatus
  authorId: string
  userId: string
  roles: Role[]
}

/**
 * The only source of truth for which transition buttons exist.
 *
 * Mirrors the server rules in apps/api/src/routes/contents.ts:
 * - submit needs the editor or admin role, and a non-admin must be the author
 * - approve/reject/publish/unpublish need reviewer or admin, and never the author
 *   (the server answers SELF_REVIEW_FORBIDDEN otherwise)
 *
 * Hiding a button is presentation only; the server still decides.
 */
export function availableActions({ status, authorId, userId, roles }: ActionContext): ContentAction[] {
  const isAuthor = authorId === userId
  const isAdmin = roles.includes('admin')
  const isEditor = roles.includes('editor')
  const canReview = (roles.includes('reviewer') || isAdmin) && !isAuthor

  switch (status) {
    case 'draft':
      return isAdmin || (isEditor && isAuthor) ? ['submit'] : []
    case 'pending_review':
      return canReview ? ['approve', 'reject'] : []
    case 'approved':
      return canReview ? ['publish'] : []
    case 'published':
      return canReview ? ['unpublish'] : []
    default:
      return []
  }
}

export interface ActionMeta {
  label: string
  /** Confirmation copy; `null` means the action runs immediately. */
  confirm: { title: string; description: string; confirmText: string; danger: boolean } | null
}

export const ACTION_META: Record<ContentAction, ActionMeta> = {
  submit: {
    label: '送审',
    confirm: null,
  },
  approve: {
    label: '通过',
    confirm: null,
  },
  reject: {
    label: '驳回',
    confirm: null,
  },
  publish: {
    label: '发布',
    confirm: {
      title: '确认发布这篇内容？',
      description: '发布后将在小程序与公开 API 立即可见。',
      confirmText: '确认发布',
      danger: false,
    },
  },
  unpublish: {
    label: '下架',
    confirm: {
      title: '确认下架这篇内容？',
      description: '下架后公开端立即不可见，内容回到草稿状态。',
      confirmText: '确认下架',
      danger: true,
    },
  },
}
