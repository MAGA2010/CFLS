import { describe, expect, it, vi } from 'vitest'
import { useSearch } from '../src/composables/useSearch'
import {
  collectAllTypes, collectSearchResults, collectTyped, filterResults, matchesKeyword,
  normalizeKeyword, searchLimits, searchScopeHint, searchTypeOptions, type SearchRead,
} from '../src/lib/search'
import type { ContentSummary, ListPublicContents } from '../src/api/public'

const requestId = 'c6721dcc-c52a-4bf5-8d21-2961ea928e76'
const item = (id: string, overrides: Partial<ContentSummary> = {}): ContentSummary => ({
  id,
  type: 'news',
  category: 'updates',
  title: `标题 ${id}`,
  summary: null,
  body: '正文',
  isDemo: true,
  publishedAt: '2026-11-23T00:00:00.000Z',
  ...overrides,
})
const page = (data: ContentSummary[], number = 1, total = data.length, pageSize = 20): ListPublicContents => ({
  data, requestId, meta: { page: number, pageSize, total },
})

describe('搜索关键词与结果过滤', () => {
  it('空白折叠、裁剪到 60 字符，空关键词不可搜索', () => {
    expect(normalizeKeyword('  AP   课程  ')).toBe('AP 课程')
    expect(normalizeKeyword('x'.repeat(searchLimits.keyword + 10))).toHaveLength(searchLimits.keyword)
    expect(normalizeKeyword('   ')).toBe('')
  })

  it('只匹配标题与摘要，不匹配正文，避免块 JSON 误命中', () => {
    const record = item('a', { title: 'AP 课程介绍', summary: '适合十年级', body: '{"version":1,"blocks":[]}' })
    expect(matchesKeyword(record, 'ap 课程')).toBe(true)
    expect(matchesKeyword(record, '十年级')).toBe(true)
    expect(matchesKeyword(record, 'blocks')).toBe(false)
  })

  it('按标题命中优先、发布时间倒序，并对重复 id 去重', () => {
    const older = item('older', { title: '关于 AP 的旧文', publishedAt: '2026-01-01T00:00:00.000Z' })
    const newer = item('newer', { title: '关于 AP 的新文', publishedAt: '2026-05-01T00:00:00.000Z' })
    const summaryHit = item('summary', { title: '其他', summary: 'AP 说明', publishedAt: '2026-12-01T00:00:00.000Z' })
    const results = filterResults([older, summaryHit, newer, newer], 'AP')
    expect(results.map(({ id }) => id)).toEqual(['newer', 'older', 'summary'])
  })

  it('结果为空时返回空数组', () => {
    expect(filterResults([item('a')], '不存在')).toEqual([])
    expect(filterResults([item('a')], '   ')).toEqual([])
  })
})

describe('搜索采集器（服务端搜索接口未提供时的降级策略）', () => {
  it('“全部”并发读取 8 个内容类型的第一页；部分失败标记 partial', async () => {
    const read = vi.fn<SearchRead>().mockImplementation(async (type) => {
      if (type === 'news') throw { kind: 'network' }
      return page([item(`${type}-1`, { type: type === 'all' ? 'news' : type, title: `${type} 公告` })])
    })
    const outcome = await collectAllTypes(read, '公告')
    expect(read).toHaveBeenCalledTimes(8)
    expect(new Set(read.mock.calls.map(([type]) => type)).size).toBe(8)
    expect(outcome.items).toHaveLength(7)
    expect(outcome.partial).toBe(true)
    expect(outcome.truncated).toBe(false)
  })

  it('“全部”全部失败时抛出首个错误，而不是显示“无结果”', async () => {
    const read = vi.fn<SearchRead>().mockRejectedValue({ kind: 'network' })
    await expect(collectAllTypes(read, '课程')).rejects.toMatchObject({ kind: 'network' })
  })

  it('单类型最多读取 3 页，达到上限标记 truncated', async () => {
    const read = vi.fn<SearchRead>().mockImplementation(async (_type, number) =>
      page([item(`p${number}`)], number, 100))
    const outcome = await collectTyped(read, 'academics', '不存在')
    expect(read).toHaveBeenCalledTimes(searchLimits.typedPages)
    expect(read.mock.calls.map(([, number]) => number)).toEqual([1, 2, 3])
    expect(outcome.truncated).toBe(true)
    expect(outcome.scanned).toBe(3)
  })

  it('单类型第一页失败抛出；后续页失败保留已读结果并标记 partial', async () => {
    const firstPageError: SearchRead = vi.fn().mockRejectedValue({ kind: 'timeout' })
    await expect(collectTyped(firstPageError, 'news', 'x')).rejects.toMatchObject({ kind: 'timeout' })

    const laterPageError = vi.fn<SearchRead>()
      .mockResolvedValueOnce(page([item('a', { title: '校历' })], 1, 40))
      .mockRejectedValueOnce({ kind: 'network' })
    const outcome = await collectTyped(laterPageError, 'academics', '校历')
    expect(outcome.partial).toBe(true)
    expect(outcome.items.map(({ id }) => id)).toEqual(['a'])
  })

  it('筛选为具体类型时走单类型采集，全部类型时走全部采集', async () => {
    const read = vi.fn<SearchRead>().mockResolvedValue(page([item('a', { title: '招生简章' })]))
    await collectSearchResults(read, 'admissions', '招生')
    expect(read).toHaveBeenCalledTimes(1)
    expect(read.mock.calls[0][0]).toBe('admissions')
    read.mockClear()
    await collectSearchResults(read, 'all', '招生')
    expect(read).toHaveBeenCalledTimes(8)
  })

  it('筛选标签与范围提示与协议一致', () => {
    expect(searchTypeOptions[0]).toEqual({ value: 'all', label: '全部' })
    expect(searchTypeOptions).toHaveLength(9)
    expect(searchScopeHint('all')).toContain('8 个内容类型')
    expect(searchScopeHint('news')).toContain('新闻')
  })
})

describe('搜索状态机', () => {
  it('空白关键词回到 idle，不发请求', async () => {
    const read = vi.fn<SearchRead>()
    const search = useSearch(read)
    await search.run('   ')
    expect(read).not.toHaveBeenCalled()
    expect(search.phase.value).toBe('idle')
  })

  it('旧请求不会覆盖新查询结果', async () => {
    let finishOld!: (value: ListPublicContents) => void
    const old = new Promise<ListPublicContents>((resolve) => { finishOld = resolve })
    const read = vi.fn<SearchRead>()
      .mockReturnValueOnce(old)
      .mockResolvedValueOnce(page([item('new', { title: '课程新查询命中' })]))
    const search = useSearch(read)
    search.filter.value = 'news'
    const pending = search.run('公告')
    await search.run('课程')
    finishOld(page([item('old', { title: '旧查询命中' })]))
    await pending
    expect(search.items.value.map(({ id }) => id)).toEqual(['new'])
    expect(search.phase.value).toBe('ready')
  })

  it('搜索失败进入 error 并保留错误类型，retry 可重试', async () => {
    const read = vi.fn<SearchRead>().mockRejectedValueOnce({ kind: 'network' })
      .mockResolvedValueOnce(page([item('a', { title: '课程' })]))
    const search = useSearch(read)
    search.filter.value = 'news'
    await search.run('课程')
    expect(search.phase.value).toBe('error')
    expect(search.error.value).toEqual({ kind: 'network' })
    await search.retry()
    expect(search.phase.value).toBe('ready')
    expect(search.items.value).toHaveLength(1)
  })

  it('切换类型时按新类型重新检索，clear 重置状态', async () => {
    const read = vi.fn<SearchRead>().mockImplementation(async () => page([item('a', { title: '课程' })]))
    const search = useSearch(read)
    await search.run('课程')
    search.setFilter('academics')
    await Promise.resolve()
    expect(read.mock.calls.at(-1)?.[0]).toBe('academics')
    expect(search.filter.value).toBe('academics')
    search.clear()
    expect(search.keyword.value).toBe('')
    expect(search.phase.value).toBe('idle')
    expect(search.items.value).toEqual([])
  })

  it('未命中时返回 ready 空结果，由页面显示空态（BX-204）', async () => {
    const read = vi.fn<SearchRead>().mockResolvedValue(page([]))
    const search = useSearch(read)
    await search.run('没有这个内容')
    expect(search.phase.value).toBe('ready')
    expect(search.items.value).toEqual([])
    expect(search.scanned.value).toBe(0)
  })
})
