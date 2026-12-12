import { describe, expect, it } from 'vitest'
import { availableActions, type ActionContext } from '@/lib/actions'
import type { ContentStatus, Role } from '@/api/types'

const AUTHOR = 'author-1'
const OTHER = 'other-2'

function context(status: ContentStatus, roles: Role[], authorId = OTHER): ActionContext {
  return { status, authorId, userId: AUTHOR, roles }
}

describe('availableActions', () => {
  const cases: Array<{
    name: string
    status: ContentStatus
    roles: Role[]
    authorId?: string
    expected: string[]
  }> = [
    { name: '作者 editor 可送审自己的草稿', status: 'draft', roles: ['editor'], authorId: AUTHOR, expected: ['submit'] },
    { name: 'editor 不能送审他人草稿', status: 'draft', roles: ['editor'], authorId: OTHER, expected: [] },
    { name: 'admin 可送审任意草稿', status: 'draft', roles: ['admin'], authorId: OTHER, expected: ['submit'] },
    { name: 'reviewer 不送审', status: 'draft', roles: ['reviewer'], expected: [] },
    { name: 'admissions 不碰内容', status: 'draft', roles: ['admissions'], expected: [] },
    {
      name: 'reviewer 可审核他人待审内容',
      status: 'pending_review',
      roles: ['reviewer'],
      expected: ['approve', 'reject'],
    },
    {
      name: '作者不能审核自己的待审内容',
      status: 'pending_review',
      roles: ['reviewer'],
      authorId: AUTHOR,
      expected: [],
    },
    {
      name: 'admin 作者也不能自审',
      status: 'pending_review',
      roles: ['admin'],
      authorId: AUTHOR,
      expected: [],
    },
    {
      name: 'reviewer 可发布他人已通过内容',
      status: 'approved',
      roles: ['reviewer'],
      expected: ['publish'],
    },
    { name: '作者不能发布自己的内容', status: 'approved', roles: ['reviewer'], authorId: AUTHOR, expected: [] },
    {
      name: 'reviewer 可下架他人已发布内容',
      status: 'published',
      roles: ['reviewer'],
      expected: ['unpublish'],
    },
    { name: '作者不能下架自己的内容', status: 'published', roles: ['reviewer'], authorId: AUTHOR, expected: [] },
    { name: 'editor 对已发布内容无动作', status: 'published', roles: ['editor'], expected: [] },
    { name: '草稿状态没有审核动作', status: 'draft', roles: ['reviewer'], expected: [] },
  ]

  for (const item of cases) {
    it(item.name, () => {
      expect(availableActions(context(item.status, item.roles, item.authorId))).toEqual(item.expected)
    })
  }
})
