import { contentTypes } from '../api/generated'
import type { ContentSummary, ContentType, ListPublicContents } from '../api/public'

/** 服务端搜索契约（A 的 v3 候选）尚未合并，这里先在已加载数据上做客户端检索。 */
export const searchLimits = {
  keyword: 60,
  pageSize: 20,
  typedPages: 3,
} as const

export type SearchTypeFilter = ContentType | 'all'

export const searchTypeLabels: Record<ContentType, string> = {
  school: '学校介绍',
  academics: '课程体系',
  outcomes: '升学指导',
  campus: '校园生活',
  student_union: '学生会',
  news: '新闻',
  admissions: '招生信息',
  contact: '联系我们',
}

export const searchTypeOptions: ReadonlyArray<{ value: SearchTypeFilter; label: string }> = [
  { value: 'all', label: '全部' },
  ...contentTypes.map((type) => ({ value: type as SearchTypeFilter, label: searchTypeLabels[type] })),
]

export function normalizeKeyword(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\s+/g, ' ').trim().slice(0, searchLimits.keyword)
}

export function isSearchableKeyword(keyword: string): boolean {
  return normalizeKeyword(keyword).length > 0
}

/** 只检索标题与摘要：正文不进入搜索索引，避免把临时内容块 JSON 当作关键词命中。 */
export function matchesKeyword(item: Pick<ContentSummary, 'title' | 'summary'>, keyword: string): boolean {
  const needle = normalizeKeyword(keyword).toLowerCase()
  if (!needle) return false
  const haystack = `${item.title}\n${item.summary ?? ''}`.toLowerCase()
  return haystack.includes(needle)
}

function publishedRank(item: ContentSummary): number {
  if (!item.publishedAt) return 0
  const time = Date.parse(item.publishedAt)
  return Number.isNaN(time) ? 0 : time
}

/** 去重、过滤并按“标题命中优先、发布时间倒序”排序。 */
export function filterResults(items: readonly ContentSummary[], keyword: string): ContentSummary[] {
  const needle = normalizeKeyword(keyword).toLowerCase()
  if (!needle) return []
  const unique = new Map<string, ContentSummary>()
  for (const item of items) {
    if (!unique.has(item.id) && matchesKeyword(item, needle)) unique.set(item.id, item)
  }
  // 对新建数组排序，不会修改调用方数据；目标库未包含 Array#toSorted。
  // oxlint-disable-next-line unicorn/no-array-sort
  return [...unique.values()].sort((left: ContentSummary, right: ContentSummary) => {
    const leftTitle = left.title.toLowerCase().includes(needle) ? 1 : 0
    const rightTitle = right.title.toLowerCase().includes(needle) ? 1 : 0
    if (leftTitle !== rightTitle) return rightTitle - leftTitle
    return publishedRank(right) - publishedRank(left)
  })
}

export type SearchOutcome = {
  items: ContentSummary[]
  scanned: number
  truncated: boolean
  partial: boolean
}

export type SearchRead = (filter: SearchTypeFilter, page: number) => Promise<ListPublicContents>

function firstFailure(results: PromiseSettledResult<ListPublicContents>[]): unknown {
  const failure = results.find((result) => result.status === 'rejected')
  return failure && failure.status === 'rejected' ? failure.reason : new Error('search failed')
}

/** “全部”只在各内容类型的第一页上检索，避免一次搜索打满公开接口。 */
export async function collectAllTypes(read: SearchRead, keyword: string): Promise<SearchOutcome> {
  const results = await Promise.allSettled(
    contentTypes.map((type) => read(type, 1)),
  )
  const fulfilled = results.filter((result): result is PromiseFulfilledResult<ListPublicContents> =>
    result.status === 'fulfilled')
  if (!fulfilled.length) throw firstFailure(results)
  const items = fulfilled.flatMap(({ value }) => value.data)
  return {
    items: filterResults(items, keyword),
    scanned: items.length,
    truncated: false,
    partial: fulfilled.length !== results.length,
  }
}

export async function collectTyped(read: SearchRead, type: ContentType, keyword: string): Promise<SearchOutcome> {
  const collected: ContentSummary[] = []
  let scanned = 0
  let truncated = false
  let partial = false
  for (let page = 1; page <= searchLimits.typedPages; page += 1) {
    let result: ListPublicContents
    try {
      result = await read(type, page)
    } catch (cause) {
      if (page === 1) throw cause
      partial = true
      break
    }
    collected.push(...result.data)
    scanned += result.data.length
    const hasMore = result.data.length > 0 && page * result.meta.pageSize < result.meta.total
    if (!hasMore) break
    if (page === searchLimits.typedPages) truncated = true
  }
  return {
    items: filterResults(collected, keyword),
    scanned,
    truncated,
    partial,
  }
}

export async function collectSearchResults(
  read: SearchRead,
  filter: SearchTypeFilter,
  keyword: string,
): Promise<SearchOutcome> {
  return filter === 'all' ? collectAllTypes(read, keyword) : collectTyped(read, filter as ContentType, keyword)
}

export function searchScopeHint(filter: SearchTypeFilter): string {
  return filter === 'all'
    ? `在 ${contentTypes.length} 个内容类型各自最新一页中检索标题与摘要。`
    : `在“${searchTypeLabels[filter as ContentType]}”最近 ${searchLimits.typedPages * searchLimits.pageSize} 条已发布内容中检索标题与摘要。`
}
