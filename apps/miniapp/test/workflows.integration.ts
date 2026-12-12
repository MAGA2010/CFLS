import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { asClientError, createClient, type ClientError, type Transport } from '../src/api/client'
import { apiPaths } from '../src/api/generated'
import { createPublicApi, type ContentType } from '../src/api/public'
import { useContentList } from '../src/composables/useContentList'
import { useIdempotentSubmit } from '../src/composables/useIdempotentSubmit'
import { parseContentDocument } from '../src/lib/contentBlocks'
import { errorMessage } from '../src/lib/errorMessage'
import { toInquiryRequest } from '../src/lib/inquiry'
import { collectSearchResults, matchesKeyword, type SearchRead } from '../src/lib/search'

const origin = process.env.CFLS_B_API_URL
const seedFile = process.env.CFLS_B_SEED_FILE
const trustedOrigin = process.env.CFLS_B_ORIGIN || 'http://127.0.0.1:5174'
if (!origin || !seedFile) throw new Error('Set CFLS_B_API_URL and CFLS_B_SEED_FILE for a synthetic test environment.')
const seedOutput = readFileSync(seedFile, 'utf8')
const { credentials } = JSON.parse(seedOutput.slice(seedOutput.indexOf('{'))) as {
  credentials: Record<'editor' | 'reviewer' | 'admissions', string>
}

const http: Transport = async ({ url, method, headers, body, signal }) => {
  const controller = new AbortController()
  signal.onAbort(() => controller.abort())
  const result = await fetch(url, { method, headers, body: body && JSON.stringify(body), signal: controller.signal })
  const responseHeaders: Record<string, string> = {}
  result.headers.forEach((value, name) => { responseHeaders[name] = value })
  return {
    status: result.status,
    headers: responseHeaders,
    data: await result.json(),
  }
}
const api = createPublicApi(createClient({ baseUrl: origin, transport: http }), true)
const read: SearchRead = (filter, page) => api.list({ type: filter as ContentType, page, pageSize: 20 })

const sessions = new Map<keyof typeof credentials, ReturnType<typeof createSession>>()

/** 登录接口按 IP 与用户名各限流 5 次/分钟，因此整个集成文件内每个角色只登录一次。 */
function login(role: keyof typeof credentials) {
  const cached = sessions.get(role)
  if (cached) return cached
  const created = createSession(role)
  sessions.set(role, created)
  return created
}

async function createSession(role: keyof typeof credentials) {
  const response = await fetch(origin + '/v1/admin/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: trustedOrigin },
    body: JSON.stringify({ username: 'demo-' + role, password: credentials[role] }),
  })
  expect(response.status).toBe(200)
  const { data } = await response.json()
  expect(['local', 'staging']).toContain(data.environment)
  expect(data.roles).toContain(role)
  const cookie = response.headers.getSetCookie().map((entry) => entry.split(';')[0]).join('; ')
  expect(cookie).not.toBe('')
  const headers = { Cookie: cookie, 'X-CSRF-Token': String(data.csrfToken), 'Content-Type': 'application/json' }
  return async function request(path: string, expectedStatus: number, body?: object) {
    const result = await fetch(origin + path, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) })
    expect(result.status).toBe(expectedStatus)
    return result.json()
  }
}

describe('A 的真实测试 API 与 B 客户端', () => {
  it('BX-303～305 只读取已发布的新闻，审核发布后可见，下架后列表和详情都不可见', async () => {
    const editor = await login('editor')
    const reviewer = await login('reviewer')
    const records: Array<{ id: string; version: number; title: string; body: string }> = []
    const prefix = `合成：B 端联调 ${randomUUID().slice(0, 8)}`
    try {
      for (const label of ['A', 'B']) {
        const title = `${prefix} ${label}`
        const body = `合成新闻 ${label}\n第二段与 ${label} 对应。`
        const created = await editor('/v1/admin/contents', 201, {
          type: 'news', category: 'updates', title, summary: `合成摘要 ${label}`, body, isDemo: true,
        })
        const record = { id: String(created.data.id), version: Number(created.data.version), title, body }
        await expect(api.detail(record.id)).rejects.toMatchObject({ kind: 'api', status: 404, code: 'NOT_FOUND' })
        const draftList = await api.list({ type: 'news', page: 1, pageSize: 20 })
        expect(draftList.data.some(({ id }) => id === record.id)).toBe(false)

        const contentPath = '/v1/admin/contents/' + record.id
        const submitted = await editor(contentPath + '/submit', 200, { version: record.version })
        const approved = await reviewer(contentPath + '/approve', 200, { version: submitted.data.version })
        const published = await reviewer(contentPath + '/publish', 200, { version: approved.data.version })
        records.push({ ...record, version: Number(published.data.version) })
      }

      const listed = await api.list({ type: 'news', page: 1, pageSize: 20 })
      for (const record of records) {
        expect(listed.data.find(({ id }) => id === record.id)?.title).toBe(record.title)
        await expect(api.detail(record.id)).resolves.toMatchObject({ title: record.title, body: record.body, isDemo: true })
      }
    } finally {
      for (const { id, version } of records) {
        await reviewer(`/v1/admin/contents/${id}/unpublish`, 200, { version })
      }
    }
    const refreshed = await api.list({ type: 'news', page: 1, pageSize: 20 })
    for (const { id } of records) {
      expect(refreshed.data.some((item) => item.id === id)).toBe(false)
      await expect(api.detail(id)).rejects.toMatchObject({ kind: 'api', status: 404, code: 'NOT_FOUND' })
    }
  })

  it('BX-403/BX-405 服务端已写入但客户端丢失响应时，手动重试返回原记录且总数只增加一条', async () => {
    const admissions = await login('admissions')
    const before = await admissions('/v1/admin/inquiries?page=1&pageSize=20', 200)
    const seenStatuses: number[] = []
    const lostResponse: Transport = async (request) => {
      const response = await http(request)
      seenStatuses.push(response.status)
      if (seenStatuses.length === 1) throw { kind: 'network' }
      expect(response.headers?.['idempotent-replay']).toBe('true')
      return response
    }
    const running = createPublicApi(createClient({ baseUrl: origin, transport: lostResponse }), true)
    const submit = useIdempotentSubmit(running.submitInquiry, async () => randomUUID())
    const draft = toInquiryRequest({
      kind: 'visit', testName: '合成联调', testContact: 'cfls-b-test@example.invalid', message: '用于验证丢失响应。',
    })
    await expect(submit.submit(draft)).resolves.toMatchObject({ kind: 'failed', error: { kind: 'network' } })
    const retry = await submit.submit(draft)
    expect(seenStatuses).toEqual([201, 200])
    expect(retry).toMatchObject({ kind: 'success', value: { replayed: true } })
    if (retry.kind !== 'success') throw new Error('Missing replay result.')
    const after = await admissions('/v1/admin/inquiries?page=1&pageSize=20', 200)
    expect(after.meta.total).toBe(before.meta.total + 1)
    expect(after.data.some((entry: { id: string; isTest: boolean }) =>
      entry.id === retry.value.data.id && entry.isTest)).toBe(true)
  })

  it('E04 真实 API 拒绝无效分页并保留错误码和请求编号', async () => {
    const client = createClient({
      baseUrl: origin,
      transport: async (request) => {
        const response = await http(request)
        expect(response.status).toBe(400)
        return response
      },
    })
    await expect(client.request(apiPaths.listPublicContents, { query: { page: 0 } }))
      .rejects.toMatchObject({ kind: 'api', code: 'VALIDATION_FAILED', status: 400, requestId: expect.any(String) })
  })

  it('BX-103 真实 API 对不存在的内容返回 404 且带 requestId', async () => {
    await expect(api.detail(randomUUID())).rejects.toMatchObject({
      kind: 'api', status: 404, code: 'NOT_FOUND', requestId: expect.any(String),
    })
  })

  it('BX-204/BX-302 真实 API 分类筛选与分页字段可用，空结果不是错误', async () => {
    const school = await api.list({ type: 'school', category: 'overview', page: 1, pageSize: 20 })
    expect(school.data.every(({ type }) => type === 'school')).toBe(true)
    expect(school.meta).toMatchObject({ page: 1, pageSize: 20, total: expect.any(Number) })

    const studentUnion = await api.list({ type: 'student_union', category: 'notices', page: 1, pageSize: 20 })
    expect(Array.isArray(studentUnion.data)).toBe(true)
    expect(studentUnion.data.every(({ type, category }) => type === 'student_union' && category === 'notices')).toBe(true)
  })

  it('WP-03 真实 API 正文中的候选内容块可被解析为类型化块并安全降级', async () => {
    const editor = await login('editor')
    const reviewer = await login('reviewer')
    const prefix = `合成：内容块联调 ${randomUUID().slice(0, 8)}`
    const blocksDocument = {
      version: 1,
      blocks: [
        { type: 'heading', level: 2, text: '发展历程' },
        { type: 'timeline', title: '里程碑', items: [
          { time: '2010', title: '建校', text: '合成时间轴条目。' },
          { time: '2020', title: '国际部成立' },
        ] },
        { type: 'paragraph', text: '合成段落正文。' },
        { type: 'faq', items: [{ question: '如何申请？', answer: '见招生信息栏目。' }] },
        { type: 'table', columns: ['年度', '人数'], rows: [['2024', '10'], ['2025']] },
        { type: 'imageGroup', items: [{ src: 'https://example.invalid/campus.jpg', alt: '合成校园图' },
          { src: 'javascript:alert(1)', alt: '非法图源应被丢弃' }] },
        { type: 'schedule', items: [{ date: '2026-09-01', title: '开学', time: '08:00', location: '主楼' }] },
        { type: 'unknown', text: '未知块应被丢弃' },
      ],
    }
    let record: { id: string; version: number } | undefined
    try {
      const created = await editor('/v1/admin/contents', 201, {
        type: 'school', category: 'history', title: `${prefix} 发展历程`, summary: '合成内容块联调',
        body: JSON.stringify(blocksDocument), isDemo: true,
      })
      record = { id: String(created.data.id), version: Number(created.data.version) }
      const contentPath = '/v1/admin/contents/' + record.id
      const submitted = await editor(contentPath + '/submit', 200, { version: record.version })
      const approved = await reviewer(contentPath + '/approve', 200, { version: submitted.data.version })
      const published = await reviewer(contentPath + '/publish', 200, { version: approved.data.version })
      record.version = Number(published.data.version)

      const detail = await api.detail(record.id)
      const document = parseContentDocument(detail.body)
      expect(document.kind).toBe('blocks')
      if (document.kind !== 'blocks') throw new Error('内容块未按候选协议解析。')
      expect(document.blocks.map(({ type }) => type)).toEqual([
        'heading', 'timeline', 'paragraph', 'faq', 'table', 'imageGroup', 'schedule',
      ])
      const table = document.blocks.find(({ type }) => type === 'table')
      expect(table).toMatchObject({ columns: ['年度', '人数'], rows: [['2024', '10'], ['2025', '']] })
      const images = document.blocks.find(({ type }) => type === 'imageGroup')
      expect(images && 'items' in images ? images.items : []).toHaveLength(1)
    } finally {
      if (record) await reviewer(`/v1/admin/contents/${record.id}/unpublish`, 200, { version: record.version })
    }
    await expect(api.detail(record!.id)).rejects.toMatchObject({ status: 404 })
  })
})

describe('真实 API 上的翻页、客户端检索与限流（BX-302 / WP-02 / BX-104）', () => {
  const batchSize = 21
  const token = '检索标记' + randomUUID().slice(0, 8)
  const bodyOnlyToken = '仅正文标记' + randomUUID().slice(0, 8)
  const published: Array<{ id: string; version: number }> = []
  let editor: Awaited<ReturnType<typeof login>> | undefined
  let reviewer: Awaited<ReturnType<typeof login>> | undefined

  beforeAll(async () => {
    editor = await login('editor')
    reviewer = await login('reviewer')
    for (let index = 0; index < batchSize; index += 1) {
      const inTitle = index < 3
      const inSummary = index >= 3 && index < 6
      const title = inTitle ? token + ' 标题命中 ' + index : '合成新闻 ' + index
      const summary = inSummary ? token + ' 摘要命中 ' + index : '合成摘要 ' + index
      const body = index === 6 ? '正文包含 ' + bodyOnlyToken + '，标题与摘要不含' : '合成正文 ' + index
      const created = await editor('/v1/admin/contents', 201, {
        type: 'news', category: 'updates', title, summary, body, isDemo: true,
      })
      const id = String(created.data.id)
      const contentPath = '/v1/admin/contents/' + id
      const submitted = await editor(contentPath + '/submit', 200, { version: Number(created.data.version) })
      const approved = await reviewer(contentPath + '/approve', 200, { version: submitted.data.version })
      const result = await reviewer(contentPath + '/publish', 200, { version: approved.data.version })
      published.push({ id, version: Number(result.data.version) })
    }
  }, 120_000)

  afterAll(async () => {
    if (!reviewer) return
    for (const record of published) {
      await reviewer('/v1/admin/contents/' + record.id + '/unpublish', 200, { version: record.version })
    }
  }, 120_000)

  it('BX-302 真实数据超过一页时触底加载、去重并在末页结束，下拉刷新回到第一页', async () => {
    const list = useContentList((page) => api.list({ type: 'news', page, pageSize: 20 }))
    await list.refresh()
    expect(list.items.value).toHaveLength(20)
    expect(list.hasMore.value).toBe(true)
    expect(list.error.value).toBeUndefined()
    await list.loadMore()
    const ids = list.items.value.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThan(20)
    expect(list.hasMore.value).toBe(false)
    expect(list.paginationError.value).toBeUndefined()
    const total = (await api.list({ type: 'news', page: 1, pageSize: 20 })).meta.total
    expect(ids).toHaveLength(total)
    await list.refresh()
    expect(list.items.value).toHaveLength(20)
  })

  it('WP-02 客户端检索在真实 API 上只命中标题与摘要，并如实报告扫描范围', async () => {
    const typed = await collectSearchResults(read, 'news', token)
    expect(typed.items).toHaveLength(6)
    expect(typed.items.every((item) => matchesKeyword(item, token))).toBe(true)
    expect(typed.partial).toBe(false)
    expect(typed.truncated).toBe(false)
    expect(typed.scanned).toBeGreaterThanOrEqual(batchSize)

    const bodyOnly = await collectSearchResults(read, 'news', bodyOnlyToken)
    expect(bodyOnly.items).toEqual([])

    // “全部”只检索各内容类型的第一页，因此命中数不超过按类型翻页的检索结果。
    const firstPage = await api.list({ type: 'news', page: 1, pageSize: 20 })
    const firstPageMatches = firstPage.data.filter((item) => matchesKeyword(item, token)).length
    const all = await collectSearchResults(read, 'all', token)
    expect(all.items).toHaveLength(firstPageMatches)
    expect(all.items.every((item) => matchesKeyword(item, token))).toBe(true)
    expect(all.partial).toBe(false)
    expect(typed.items.length).toBeGreaterThanOrEqual(all.items.length)

    const otherType = await collectSearchResults(read, 'school', token)
    expect(otherType.items).toEqual([])
  })

  it.runIf(process.env.CFLS_B_EXPECT_RATE_LIMIT === '1')(
    'BX-104 真实限流返回 429：客户端按错误码提示，且 POST 不自动重试',
    async () => {
      let attempts = 0
      const counting: Transport = async (request) => {
        attempts += 1
        return http(request)
      }
      const client = createClient({ baseUrl: origin, transport: counting })
      let limited: ClientError | undefined
      let iterations = 0
      for (let index = 0; index < 12 && !limited; index += 1) {
        iterations += 1
        try {
          await client.request(apiPaths.createTestInquiry, {
            method: 'POST',
            body: {
              kind: 'consultation',
              testName: '限流联调',
              testContact: 'rate-limit@example.invalid',
              message: '',
              isTest: true,
            },
            idempotencyKey: randomUUID(),
          })
        } catch (cause) {
          limited = asClientError(cause)
        }
      }
      expect(limited).toMatchObject({ kind: 'api', status: 429, code: 'RATE_LIMITED' })
      expect(errorMessage(limited as ClientError)).toBe('操作太频繁，请稍后再试')
      expect(attempts).toBe(iterations)
    },
  )
})
