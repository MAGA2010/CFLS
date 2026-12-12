import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import type { ClientError } from '../src/api/client'
import type { ContentSummary, ListPublicContents } from '../src/api/public'
import { useContentList } from '../src/composables/useContentList'
import { useIdempotentSubmit } from '../src/composables/useIdempotentSubmit'
import { useResource } from '../src/composables/useResource'
import { feedTitle } from '../src/lib/feed'
import { errorMessage } from '../src/lib/errorMessage'
import { mapInquiryErrors, toInquiryRequest } from '../src/lib/inquiry'

const requestId = 'c6721dcc-c52a-4bf5-8d21-2961ea928e76'
const here = dirname(fileURLToPath(import.meta.url))
const source = (relative: string) => readFileSync(join(here, relative), 'utf8')

const makeItem = (id: string, overrides: Partial<ContentSummary> = {}): ContentSummary => ({
  id,
  title: '合成标题 ' + id,
  summary: null,
  body: '合成正文',
  type: 'news',
  category: 'updates',
  isDemo: true,
  publishedAt: '2026-12-10T00:00:00.000Z',
  ...overrides,
})

const listPage = (page: number, total: number, ids: string[]): ListPublicContents => ({
  data: ids.map((id) => makeItem(id)),
  meta: { page, pageSize: 20, total },
  requestId,
})

const mocks = vi.hoisted(() => ({
  detail: vi.fn(),
  onLoad: undefined as ((options?: Record<string, string>) => void) | undefined,
  onShare: undefined as (() => { title: string; path: string }) | undefined,
}))

vi.mock('@dcloudio/uni-app', () => ({
  onLoad: (handler: (options?: Record<string, string>) => void) => {
    mocks.onLoad = handler
  },
  onPullDownRefresh: () => {},
  onShareAppMessage: (handler: () => { title: string; path: string }) => {
    mocks.onShare = handler
  },
}))

vi.mock('../src/api', () => ({ publicApi: { detail: mocks.detail } }))

describe('通用列表页状态矩阵（任务书第 6 节）', () => {
  it('加载中：首屏请求未返回时保持骨架态，返回后结束加载', async () => {
    let finish!: (value: ListPublicContents) => void
    const pending = new Promise<ListPublicContents>((resolve) => { finish = resolve })
    const list = useContentList(() => pending)
    const running = list.refresh()
    expect(list.initialLoading.value).toBe(true)
    finish(listPage(1, 1, ['a']))
    await running
    expect(list.initialLoading.value).toBe(false)
    expect(list.items.value.map((item) => item.id)).toEqual(['a'])
  })

  it('空数据：没有已发布内容时进入空态，不产生错误态', async () => {
    const list = useContentList(async () => listPage(1, 0, []))
    await list.refresh()
    expect(list.items.value).toEqual([])
    expect(list.error.value).toBeUndefined()
    expect(list.paginationError.value).toBeUndefined()
    expect(list.hasMore.value).toBe(false)
    expect(list.initialLoading.value).toBe(false)
  })

  it('首次加载网络失败：进入错误态而不是空态，重试后恢复且不重复堆积', async () => {
    const read = vi.fn()
      .mockRejectedValueOnce({ kind: 'network' })
      .mockResolvedValueOnce(listPage(1, 1, ['a']))
    const list = useContentList(read)
    await list.refresh()
    const failure = list.error.value
    expect(failure).toEqual({ kind: 'network' })
    expect(list.items.value).toEqual([])
    expect(list.initialLoading.value).toBe(false)
    expect(errorMessage(failure as ClientError)).toBe('网络不可用，请检查连接后重试')
    await list.refresh()
    expect(list.error.value).toBeUndefined()
    expect(list.items.value.map((item) => item.id)).toEqual(['a'])
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('5xx：保留 requestId 供排查，文案为服务暂不可用', async () => {
    const list = useContentList(async () => {
      throw { kind: 'api', status: 503, code: 'INTERNAL_ERROR', requestId }
    })
    await list.refresh()
    const failure = list.error.value
    expect(failure).toMatchObject({ kind: 'api', status: 503, code: 'INTERNAL_ERROR', requestId })
    expect(errorMessage(failure as ClientError)).toBe('服务暂不可用，请稍后重试')
  })

  it('分页加载失败：保留已加载项并可重试同一页，成功后去重追加', async () => {
    const read = vi.fn()
      .mockResolvedValueOnce(listPage(1, 40, ['a', 'b']))
      .mockRejectedValueOnce({ kind: 'network' })
      .mockResolvedValueOnce(listPage(2, 40, ['b', 'c']))
    const list = useContentList(read)
    await list.refresh()
    expect(list.hasMore.value).toBe(true)
    await list.loadMore()
    expect(list.paginationError.value).toEqual({ kind: 'network' })
    expect(list.error.value).toBeUndefined()
    expect(list.items.value.map((item) => item.id)).toEqual(['a', 'b'])
    await list.loadMore()
    expect(list.paginationError.value).toBeUndefined()
    expect(list.items.value.map((item) => item.id)).toEqual(['a', 'b', 'c'])
    expect(read.mock.calls).toEqual([[1], [2], [2]])
  })

  it('没有更多了：最后一页之后 hasMore 为 false，触底不再发请求', async () => {
    const read = vi.fn()
      .mockResolvedValueOnce(listPage(1, 2, ['a', 'b']))
    const list = useContentList(read)
    await list.refresh()
    expect(list.hasMore.value).toBe(false)
    await list.loadMore()
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('加载中重复触底不会发出并发请求', async () => {
    let finish!: (value: ListPublicContents) => void
    const pending = new Promise<ListPublicContents>((resolve) => { finish = resolve })
    const read = vi.fn()
      .mockResolvedValueOnce(listPage(1, 40, ['a']))
      .mockReturnValueOnce(pending)
    const list = useContentList(read)
    await list.refresh()
    const first = list.loadMore()
    await list.loadMore()
    expect(list.loadingMore.value).toBe(true)
    finish(listPage(2, 40, ['b']))
    await first
    expect(read).toHaveBeenCalledTimes(2)
  })
})

describe('通用/新闻详情状态矩阵（任务书第 6 节）', () => {
  it('加载中 → 就绪；失败后重试恢复，且不残留上一次的数据', async () => {
    const read = vi.fn()
      .mockRejectedValueOnce({ kind: 'network' })
      .mockResolvedValueOnce(makeItem('a'))
    const detail = useResource(read)
    expect(detail.state.value).toEqual({ status: 'loading' })
    await detail.load()
    expect(detail.state.value).toMatchObject({ status: 'error', error: { kind: 'network' } })
    await detail.load()
    expect(detail.state.value.status).toBe('ready')
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('404：进入错误态并提供返回入口（backOnNotFound）', async () => {
    const detail = useResource(async () => {
      throw { kind: 'api', status: 404, code: 'NOT_FOUND', requestId }
    })
    await detail.load()
    const state = detail.state.value
    expect(state).toMatchObject({ status: 'error', error: { status: 404, code: 'NOT_FOUND' } })
    if (state.status === 'error') {
      expect(errorMessage(state.error)).toBe('内容不存在或已下架')
    }
  })

  it('5xx：保留 requestId 供排查', async () => {
    const detail = useResource(async () => {
      throw { kind: 'api', status: 500, code: 'INTERNAL_ERROR', requestId }
    })
    await detail.load()
    expect(detail.state.value).toMatchObject({
      status: 'error',
      error: { status: 500, code: 'INTERNAL_ERROR', requestId },
    })
  })
})

describe('新闻详情页（useDetailPage）', () => {
  it('分享：就绪时分享标题与详情路径，未就绪时回退首页', async () => {
    const { useDetailPage } = await import('../src/composables/useDetailPage')
    mocks.detail.mockResolvedValue(makeItem('a'))
    const page = useDetailPage(true)
    mocks.onLoad?.({ id: 'a' })
    await vi.waitFor(() => expect(page.state.value.status).toBe('ready'))
    expect(mocks.onShare?.()).toEqual({ title: '合成标题 a', path: '/pages/news/detail?id=a' })
    mocks.detail.mockRejectedValue({ kind: 'network' })
    await page.load()
    expect(page.state.value.status).toBe('error')
    expect(mocks.onShare?.()).toEqual({ title: feedTitle, path: '/pages/home/index' })
  })

  it('新闻详情拒绝非新闻内容，避免列表与详情错配', async () => {
    const { useDetailPage } = await import('../src/composables/useDetailPage')
    mocks.detail.mockResolvedValue(makeItem('b', { type: 'school', category: 'overview' }))
    const page = useDetailPage(true)
    mocks.onLoad?.({ id: 'b' })
    await vi.waitFor(() => expect(page.state.value.status).toBe('error'))
    expect(page.state.value).toEqual({
      status: 'error',
      error: { kind: 'api', status: 404, code: 'NOT_FOUND' },
    })
  })
})

describe('首页图文流与联系页状态矩阵', () => {
  it('首页图文流：一次请求成功、空态与失败态边界清楚（BX-301）', async () => {
    const read = vi.fn().mockResolvedValueOnce(listPage(1, 1, ['a']))
    const feed = useContentList(read)
    await feed.refresh()
    expect(read).toHaveBeenCalledTimes(1)
    expect(feed.items.value.map((item) => item.id)).toEqual(['a'])
    expect(feed.error.value).toBeUndefined()

    const empty = useContentList(async () => listPage(1, 0, []))
    await empty.refresh()
    expect(empty.items.value).toEqual([])
    expect(empty.error.value).toBeUndefined()

    const failed = useContentList(async () => {
      throw { kind: 'api', status: 500, code: 'INTERNAL_ERROR', requestId }
    })
    await failed.refresh()
    expect(failed.items.value).toEqual([])
    expect(failed.error.value).toMatchObject({ status: 500, code: 'INTERNAL_ERROR', requestId })
  })

  it('联系页：加载中骨架、无已发布内容时进入待学校确认空态', async () => {
    const contact = useResource(async () => [])
    expect(contact.state.value.status).toBe('loading')
    await contact.load()
    expect(contact.state.value).toEqual({ status: 'ready', data: [] })
  })
})

describe('页面状态到界面的映射守卫（任务书第 6 节）', () => {
  it('列表体渲染骨架、错误态、分页失败横幅、空态与“没有更多了”', () => {
    const body = source('../src/components/ContentListBody.vue')
    expect(body).toContain('v-if="list.initialLoading"')
    expect(body).toContain('variant="list"')
    expect(body).toContain('v-if="list.error"')
    expect(body).toContain('back-on-not-found')
    expect(body).toContain('@retry="list.refresh"')
    expect(body).toContain('v-if="list.paginationError"')
    expect(body).toContain('加载更多失败，点击重试')
    expect(body).toContain('@tap="list.loadMore"')
    expect(body).toContain("news ? 'no-content' : 'pending-school'")
    expect(body).toContain('没有更多了')
  })

  it('详情体渲染骨架、404 返回入口与重试', () => {
    const detail = source('../src/components/ArticleDetail.vue')
    expect(detail).toContain("state.status === 'loading'")
    expect(detail).toContain('variant="detail"')
    expect(detail).toContain('back-on-not-found')
    expect(detail).toContain("emit('retry')")
  })

  it('详情体是公众号式正文：显示账号、分类标签与摘要，不添加假封面图', () => {
    const detail = source('../src/components/ArticleDetail.vue')
    expect(detail).toContain('detail-source')
    expect(detail).toContain('detail-tag')
    expect(detail).toContain('detail-summary')
    expect(detail).not.toContain('<SafeImage')
  })

  it('首页渲染单列图文流、骨架/错误/空态与触底分页，不再按栏目切块', () => {
    const home = source('../src/pages/home/index.vue')
    expect(home).toContain('useContentList')
    expect(home).toContain('FeedCard')
    expect(home).toContain('publicApi.list({ page, pageSize: feedPageSize })')
    expect(home).toContain('onReachBottom')
    expect(home).toContain('v-if="initialLoading"')
    expect(home).toContain('v-else-if="error"')
    expect(home).toContain('v-else-if="items.length === 0"')
    expect(home).not.toContain('HomeSection')
  })

  it('联系页渲染骨架、错误重试与待学校确认空态，且不提供拨号或导航', () => {
    const contact = source('../src/pages/contact/index.vue')
    expect(contact).toContain("state.status === 'loading'")
    expect(contact).toContain('@retry="load"')
    expect(contact).toContain('kind="pending-school"')
    expect(contact).toContain('待学校确认')
    expect(contact).not.toContain('makePhoneCall')
    expect(contact).not.toContain('openLocation')
  })

  it('咨询页：失败可重试、提交中禁用输入，并保留测试环境声明', () => {
    const inquiry = source('../src/pages/inquiry/index.vue')
    expect(inquiry).toContain('retry-text="重试提交"')
    expect(inquiry).toContain('@retry="submit"')
    expect(inquiry).toContain(':disabled="submitting"')
    expect(inquiry).toContain('测试环境：仅可填写虚构信息，非正式报名渠道')
  })
})

describe('咨询失败保留输入（任务书第 6 节）', () => {
  it('失败后重试复用同一 key 与同一 payload，字段级错误不回显服务端原文', async () => {
    const details = [{ path: 'testName', message: 'raw-server-text' }]
    const send = vi.fn()
      .mockRejectedValueOnce({ kind: 'api', status: 400, code: 'VALIDATION_FAILED', details })
      .mockResolvedValueOnce({ replayed: false })
    const draft = { kind: 'visit' as const, testName: '合成称呼', testContact: 'a@example.invalid', message: '' }
    const machine = useIdempotentSubmit(send, async () => 'key-1')
    const payload = toInquiryRequest(draft)
    await expect(machine.submit(payload)).resolves.toMatchObject({ kind: 'failed' })
    expect(machine.status.value).toBe('failed')
    const fieldErrors = mapInquiryErrors(details)
    expect(Object.keys(fieldErrors)).toEqual(['testName'])
    expect(fieldErrors.testName).not.toContain('raw-server-text')
    await expect(machine.submit(payload)).resolves.toMatchObject({ kind: 'success' })
    expect(send.mock.calls).toEqual([[payload, 'key-1'], [payload, 'key-1']])
    expect(draft).toEqual({ kind: 'visit', testName: '合成称呼', testContact: 'a@example.invalid', message: '' })
  })
})
