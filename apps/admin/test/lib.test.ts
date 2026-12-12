import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { conflictServerVersion, describeError, isVersionConflict } from '@/lib/errors'
import { formatDateTime, actorLabel, charCount, shortId } from '@/lib/format'
import { CATEGORY_LABEL, TYPE_LABEL, typeCategoryLabel, CONTENT_TYPES } from '@/lib/dict'

describe('describeError', () => {
  const cases: Array<[string, number, string]> = [
    ['AUTH_FAILED', 401, '用户名或密码错误'],
    ['FORBIDDEN', 403, '当前账号没有此操作的权限'],
    ['SELF_REVIEW_FORBIDDEN', 403, '不能审核自己提交的内容'],
    ['CSRF_INVALID', 403, '会话已更新，请重试'],
    ['VERSION_CONFLICT', 409, '内容已被他人修改，请查看最新版本'],
    ['INVALID_TRANSITION', 409, '当前状态不允许该操作，已刷新最新状态'],
    ['RATE_LIMITED', 429, '操作过于频繁，请稍后再试'],
    ['NOT_FOUND', 404, '内容不存在，或当前账号无权查看'],
  ]

  for (const [code, status, message] of cases) {
    it(`maps ${code} to fixed copy`, () => {
      expect(describeError(new ApiError(code, status, 'raw'))).toBe(message)
    })
  }

  it('includes the request id for 5xx', () => {
    const error = new ApiError('INTERNAL_ERROR', 500, 'boom', undefined, 'req-42')
    expect(describeError(error)).toContain('req-42')
  })

  it('falls back for unknown values', () => {
    expect(describeError(new Error('x'))).toBe('发生未知错误，请稍后重试')
  })
})

describe('conflict helpers', () => {
  it('reads the server version from details', () => {
    const error = new ApiError('VERSION_CONFLICT', 409, 'c', { currentVersion: 4 })
    expect(isVersionConflict(error)).toBe(true)
    expect(conflictServerVersion(error)).toBe(4)
  })

  it('returns null when the version is missing', () => {
    expect(conflictServerVersion(new ApiError('VERSION_CONFLICT', 409, 'c'))).toBeNull()
    expect(conflictServerVersion(new Error('x'))).toBeNull()
  })
})

describe('format helpers', () => {
  it('formats an ISO timestamp for display', () => {
    const iso = new Date(2026, 11, 11, 9, 5).toISOString()
    expect(formatDateTime(iso)).toBe('2026-12-11 09:05')
  })

  it('renders a dash for missing timestamps', () => {
    expect(formatDateTime(null)).toBe('—')
    expect(formatDateTime('not-a-date')).toBe('—')
  })

  it('labels the current actor by name and others by short id', () => {
    expect(actorLabel('user-1', 'user-1', 'demo-admin')).toBe('demo-admin（我）')
    expect(actorLabel('abcdefgh-1234', 'user-1', 'demo-admin')).toBe('abcdefgh')
    expect(actorLabel(null, 'user-1', 'demo-admin')).toBe('—')
    expect(shortId('abcdefgh-1234')).toBe('abcdefgh')
  })

  it('counts characters rather than UTF-16 units', () => {
    expect(charCount('中文')).toBe(2)
    expect(charCount('😀')).toBe(1)
  })
})

describe('dictionary', () => {
  it('covers 25 columns plus the student union', () => {
    const total = CONTENT_TYPES.reduce((sum, type) => sum + type.categories.length, 0)
    expect(total).toBe(26)
  })

  it('labels every declared pair', () => {
    for (const type of CONTENT_TYPES) {
      expect(TYPE_LABEL[type.value]).toBeTruthy()
      for (const category of type.categories) {
        expect(CATEGORY_LABEL[`${type.value}:${category.value}`]).toBe(category.label)
      }
    }
  })

  it('builds a readable combined label', () => {
    expect(typeCategoryLabel('news', 'updates')).toBe('新闻动态 · 新闻、活动与通知')
    expect(typeCategoryLabel('unknown', 'x')).toBe('unknown · x')
  })
})
