import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import RouterHost from './RouterHost.vue'
import EditPage from '@/pages/contents/edit.vue'
import { ApiError } from '@/api/client'
import * as api from '@/api'
import type { AdminContent, Role } from '@/api/types'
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

const draft: AdminContent = {
  id: '11111111-1111-4111-8111-111111111111',
  type: 'news',
  category: 'updates',
  title: '合成新闻：联调通知一',
  summary: '第一条合成新闻。',
  body: '正文第一段。',
  publishedAt: null,
  isDemo: true,
  status: 'draft',
  version: 1,
  authorId: 'me-1',
  reviewerId: null,
  updatedAt: '2026-12-11T10:00:00.000Z',
}

function emptyRoute() {
  return { render: () => null }
}

type TestUser = { id: string; username: string; roles: Role[] }

async function mountAt(
  path: string,
  user: TestUser = { id: 'me-1', username: 'demo-editor', roles: ['editor'] },
): Promise<{ wrapper: VueWrapper; router: Router; pinia: Pinia }> {
  const pinia = createPinia()
  setActivePinia(pinia)
  const session = useSessionStore(pinia)
  session.user = { ...user, environment: 'local' }
  session.status = 'authenticated'

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/contents', name: 'contents', component: emptyRoute() },
      { path: '/contents/new', name: 'contentNew', component: EditPage },
      { path: '/contents/:id', name: 'contentEdit', component: EditPage },
      { path: '/contents/:id/history', name: 'contentHistory', component: emptyRoute() },
    ],
  })
  await router.push(path)
  await router.isReady()

  const wrapper = mount(RouterHost, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { wrapper, router, pinia }
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text)
}

beforeEach(() => {
  vi.clearAllMocks()
  mocked.getContent.mockResolvedValue({ ...draft })
})

describe('editor page', () => {
  it('creates a draft through POST and then switches to the edit route', async () => {
    const created = { ...draft, id: '22222222-2222-4222-8222-222222222222' }
    mocked.createContent.mockResolvedValue(created)

    const { wrapper, router } = await mountAt('/contents/new')

    await wrapper.find('#field-type').setValue('news')
    await flushPromises()
    await wrapper.find('#field-category').setValue('updates')
    await wrapper.find('#field-title').setValue('合成新闻：新建草稿')
    await wrapper.find('textarea.body').setValue('这是正文。')

    await buttonByText(wrapper, '保存')?.trigger('click')
    await flushPromises()

    expect(mocked.createContent).toHaveBeenCalledTimes(1)
    expect(mocked.createContent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'news',
        category: 'updates',
        title: '合成新闻：新建草稿',
        body: '这是正文。',
        isDemo: true,
      }),
    )
    expect(router.currentRoute.value.name).toBe('contentEdit')
    expect(router.currentRoute.value.params.id).toBe(created.id)
  })

  it('blocks saving an empty title and shows a field error without calling the API', async () => {
    const { wrapper } = await mountAt('/contents/new')

    await wrapper.find('#field-type').setValue('news')
    await flushPromises()
    await wrapper.find('#field-category').setValue('updates')
    await buttonByText(wrapper, '保存')?.trigger('click')
    await flushPromises()

    expect(mocked.createContent).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('标题不能为空')
  })

  it('renders the preview as escaped text, never as HTML', async () => {
    const { wrapper } = await mountAt('/contents/new')

    const payload = '<script>alert(1)</script>'
    await wrapper.find('#field-title').setValue(payload)
    await wrapper.find('textarea.body').setValue('<img src=x onerror="alert(2)">')

    await buttonByText(wrapper, '预览')?.trigger('click')
    await flushPromises()

    const preview = wrapper.find('.preview')
    expect(preview.exists()).toBe(true)
    expect(preview.find('.preview-title').text()).toBe(payload)
    expect(preview.html()).toContain('&lt;script&gt;')
    expect(preview.element.querySelector('script')).toBeNull()
    expect(preview.element.querySelector('img')).toBeNull()
  })

  it('saves an existing draft with the current version', async () => {
    mocked.getContent.mockResolvedValue({ ...draft, version: 4 })
    mocked.updateContent.mockResolvedValue({ ...draft, version: 5, title: '改过的标题' })

    const { wrapper } = await mountAt(`/contents/${draft.id}`)
    await wrapper.find('#field-title').setValue('改过的标题')
    await buttonByText(wrapper, '保存')?.trigger('click')
    await flushPromises()

    expect(mocked.updateContent).toHaveBeenCalledWith(
      draft.id,
      expect.objectContaining({ version: 4, title: '改过的标题' }),
    )
    expect(wrapper.text()).toContain('v5')
  })

  it('opens the conflict dialog on 409 and keeps the typed input', async () => {
    mocked.getContent.mockResolvedValue({ ...draft, version: 3 })
    mocked.updateContent.mockRejectedValue(
      new ApiError('VERSION_CONFLICT', 409, 'conflict', { currentVersion: 7 }),
    )

    const { wrapper } = await mountAt(`/contents/${draft.id}`)
    await wrapper.find('#field-title').setValue('我的修改')
    await buttonByText(wrapper, '保存')?.trigger('click')
    await flushPromises()

    expect(document.body.textContent).toContain('内容已被他人修改')
    expect(document.body.textContent).toContain('v3')
    expect(document.body.textContent).toContain('v7')
    expect((wrapper.find('#field-title').element as HTMLInputElement).value).toBe('我的修改')
  })

  it('refuses to submit when the body is empty', async () => {
    mocked.getContent.mockResolvedValue({ ...draft, body: '' })

    const { wrapper } = await mountAt(`/contents/${draft.id}`)
    await buttonByText(wrapper, '送审')?.trigger('click')
    await flushPromises()

    expect(mocked.runContentAction).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('送审前必须填写正文')
  })

  it('hides review buttons when the reviewer is the author', async () => {
    mocked.getContent.mockResolvedValue({ ...draft, status: 'pending_review' })

    const { wrapper } = await mountAt(`/contents/${draft.id}`, {
      id: 'me-1',
      username: 'demo-reviewer',
      roles: ['reviewer'],
    })

    expect(buttonByText(wrapper, '通过')).toBeUndefined()
    expect(buttonByText(wrapper, '驳回')).toBeUndefined()
    expect(wrapper.text()).toContain('作者不能审核自己的内容')
  })

  it('shows approve and reject for a reviewer who is not the author', async () => {
    mocked.getContent.mockResolvedValue({ ...draft, status: 'pending_review', authorId: 'someone-else' })

    const { wrapper } = await mountAt(`/contents/${draft.id}`, {
      id: 'reviewer-9',
      username: 'demo-reviewer',
      roles: ['reviewer'],
    })

    expect(buttonByText(wrapper, '通过')).toBeDefined()
    expect(buttonByText(wrapper, '驳回')).toBeDefined()
    expect(buttonByText(wrapper, '保存')).toBeUndefined()
    expect(wrapper.text()).toContain('只读视图')
  })
})
