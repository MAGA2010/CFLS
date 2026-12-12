import { ApiError } from '@/api/client'

/**
 * Single source of user-facing error copy, keyed by `error.code`.
 * Pages must not invent their own wording (docs/系统架构与数据契约.md §6.1).
 */
export function describeError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return '发生未知错误，请稍后重试'
  }
  switch (error.code) {
    case 'AUTH_FAILED':
      return '用户名或密码错误'
    case 'UNAUTHENTICATED':
      return '会话已过期，请重新登录'
    case 'FORBIDDEN':
      return '当前账号没有此操作的权限'
    case 'SELF_REVIEW_FORBIDDEN':
      return '不能审核自己提交的内容'
    case 'CSRF_INVALID':
      return '会话已更新，请重试'
    case 'VERSION_CONFLICT':
      return '内容已被他人修改，请查看最新版本'
    case 'INVALID_TRANSITION':
      return '当前状态不允许该操作，已刷新最新状态'
    case 'IDEMPOTENCY_CONFLICT':
      return '该请求已提交过，请刷新后重试'
    case 'VALIDATION_FAILED':
      return validationMessage(error)
    case 'RATE_LIMITED':
      return '操作过于频繁，请稍后再试'
    case 'NOT_FOUND':
      return '内容不存在，或当前账号无权查看'
    case 'NETWORK_ERROR':
      return error.message
    default:
      return error.httpStatus >= 500
        ? `服务异常，请稍后重试（请求编号 ${error.requestId ?? '未知'}）`
        : error.message || '请求失败'
  }
}

function validationMessage(error: ApiError): string {
  const details = error.details
  if (typeof details === 'string') return details
  if (Array.isArray(details)) {
    const messages = details
      .map((item) => (item && typeof item === 'object' ? (item as { message?: unknown }).message : undefined))
      .filter((message): message is string => typeof message === 'string')
    if (messages.length > 0) return messages.join('；')
  }
  return '提交的内容不符合要求，请检查后重试'
}

export function isVersionConflict(error: unknown): error is ApiError {
  return error instanceof ApiError && error.code === 'VERSION_CONFLICT'
}

export function conflictServerVersion(error: unknown): number | null {
  if (!isVersionConflict(error)) return null
  const details = error.details as { currentVersion?: unknown } | undefined
  const value = details?.currentVersion
  return typeof value === 'number' ? value : null
}
