import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import RouterHost from './RouterHost.vue'
import ListPage from '@/pages/contents/list.vue'
import { ApiError } from '@/api/client'
import * as api from '@/api'
import type { AdminContent } from '@/api/types'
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

const base: AdminContent = {
  id: '11111111-1111-4111-8111-111111111111',
  type: 'news',
  category: 'updates',
  title: '合成新闻：联调通知一',
  summary: '第一条合成新闻。',
  body: '正文',
  publishedAt: null,
  isDemo: true,
  status: 'draft',
  version: 1,
  authorId: 'me-1',
  reviewerId: null,
  updatedAt: '2026-12-11T10:00:00.000Z',
}

const published: AdminContent = {
  ...base,
  id: '22222222-2222-4222-8222-222222222222',
  title: '合成：学校概况',
  type: 'school',
  category: 'overview',
  status: 'published',
  version: 3,
  publishedAt: '2026-12-10T02:00:00.000Z',
}

async function mountList(): Promise<VueWrapper> {
  const pinia = createPinia()
  setActivePinia(pinia)
  const session = useSessionStore(pinia)
  session.user = { id: 'me-1', username: 'demo-editor', roles: ['editor'], environment: 'local' }
  session.status = 'authenticated'

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/contents', name: 'contents', component: ListPage },
      { path: '/contents/new', name: 'contentNew', component: { render: () => null } },
      { path: '/contents/:id', name: 'contentEdit', component: { render: () => null } },
      { path: '/contents/:id/history', name: 'contentHistory', component: { render: () => null } },
    ],
  })
  await router.push('/contents')
  await router.isReady()

  const wrapper = mount(RouterHost, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  vi.clearAllMocks()
  mocked.listContents.mockResolvedValue({
    items: [base, published],
    meta: { page: 1, pageSize: 20, total: 2 },
  })
})

describe('content list', () => {
  it('renders rows with status, version and column labels', async () => {
    const wrapper = await mountList()

    expect(wrapper.text()).toContain('合成新闻：联调通知一')
    expect(wrapper.text()).toContain('合成：学校概况')
    expect(wrapper.text()).toContain('草稿')
    expect(wrapper.text()).toContain('已发布')
    expect(wrapper.text()).toContain('新闻动态')
    expect(wrapper.text()).toContain('v3')
    expect(mocked.listContents).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 20 }),
    )
  })

  it('offers 送审 only on the author draft and calls the transition endpoint', async () => {
    mocked.runContentAction.mockResolvedValue({ ...base, status: 'pending_review', version: 2 })
    const wrapper = await mountList()

    const submitButtons = wrapper.findAll('button').filter((button) => button.text() === '送审')
    expect(submitButtons).toHaveLength(1)

    await submitButtons[0]?.trigger('click')
    await flushPromises()

    expect(mocked.runContentAction).toHaveBeenCalledWith(base.id, 'submit', { version: 1 })
  })

  it('shows the empty state when there is no content', async () => {
    mocked.listContents.mockResolvedValue({ items: [], meta: { page: 1, pageSize: 20, total: 0 } })
    const wrapper = await mountList()

    expect(wrapper.text()).toContain('还没有内容')
    expect(wrapper.find('tbody').text()).not.toContain('合成新闻')
  })

  it('shows a retryable error state instead of a table when the request fails', async () => {
    mocked.listContents.mockRejectedValue(new ApiError('INTERNAL_ERROR', 500, 'boom', undefined, 'req-77'))
    const wrapper = await mountList()

    expect(wrapper.text()).toContain('服务异常')
    expect(wrapper.text()).toContain('req-77')
    expect(wrapper.find('table').exists()).toBe(false)

    mocked.listContents.mockResolvedValue({ items: [base], meta: { page: 1, pageSize: 20, total: 1 } })
    await wrapper.findAll('button').find((button) => button.text() === '重试')?.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('合成新闻：联调通知一')
  })

  it('resets to the first page when a filter changes', async () => {
    const wrapper = await mountList()

    await wrapper.find('#filter-status').setValue('published')
    await flushPromises()

    const lastCall = mocked.listContents.mock.calls.at(-1)?.[0]
    expect(lastCall).toMatchObject({ status: 'published', page: 1 })
  })
})
