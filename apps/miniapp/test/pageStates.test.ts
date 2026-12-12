import { describe, expect, it, vi } from 'vitest'
import { createClient, type Transport } from '../src/api/client'
import { createPublicApi } from '../src/api/public'
import { errorMessage } from '../src/lib/errorMessage'
import type { ClientError } from '../src/api/client'

const requestId = 'c6721dcc-c52a-4bf5-8d21-2961ea928e76'
const article = {
  id: 'cd8e2d86-da85-4628-906e-7e443f2359a3',
  type: 'news',
  category: 'updates',
  title: '合成新闻',
  summary: null,
  body: '正文',
  publishedAt: '2026-11-23T01:23:00.000Z',
  isDemo: true,
}
const api = (transport: Transport) =>
  createPublicApi(createClient({ baseUrl: 'https://example.invalid', transport }), true)

describe('页面错误状态与文案（BX-103/BX-104/BX-105）', () => {
  it('BX-103 非法或不存在的内容 ID 返回 404，且不发出请求', async () => {
    const transport = vi.fn<Transport>()
    await expect(api(transport).detail('not-a-uuid')).rejects.toMatchObject({
      kind: 'api', status: 404, code: 'NOT_FOUND',
    })
    expect(transport).not.toHaveBeenCalled()

    transport.mockResolvedValue({ status: 404, data: { requestId, error: { code: 'NOT_FOUND', message: '不存在' } } })
    await expect(api(transport).detail(article.id)).rejects.toMatchObject({
      kind: 'api', status: 404, code: 'NOT_FOUND', requestId,
    })
  })

  it('BX-104 429 操作过频：保留错误码、requestId，不自动重试', async () => {
    const transport = vi.fn<Transport>().mockResolvedValue({
      status: 429, data: { requestId, error: { code: 'RATE_LIMITED', message: '稍后再试' } },
    })
    const error = await api(transport).detail(article.id).catch((cause: ClientError) => cause)
    expect(error).toMatchObject({ kind: 'api', status: 429, code: 'RATE_LIMITED', requestId })
    expect(errorMessage(error as ClientError)).toBe('操作太频繁，请稍后再试')
    expect(transport).toHaveBeenCalledTimes(1)
  })

  it('BX-105 5xx 显示服务暂不可用并保留 requestId 便于排查', async () => {
    const transport = vi.fn<Transport>().mockResolvedValue({
      status: 503, data: { requestId, error: { code: 'INTERNAL_ERROR', message: '内部错误' } },
    })
    const error = await api(transport).detail(article.id).catch((cause: ClientError) => cause)
    expect(error).toMatchObject({ kind: 'api', status: 503, requestId })
    expect(errorMessage(error as ClientError)).toBe('服务暂不可用，请稍后重试')
    expect(transport).toHaveBeenCalledTimes(1)
  })

  it('按错误类型和 error.code 分派文案，不匹配服务端 message 文案', () => {
    expect(errorMessage({ kind: 'network' })).toBe('网络不可用，请检查连接后重试')
    expect(errorMessage({ kind: 'timeout' })).toBe('网络不可用，请检查连接后重试')
    expect(errorMessage({ kind: 'configuration' })).toBe('测试 API 尚未配置')
    expect(errorMessage({ kind: 'parse' })).toBe('服务暂不可用，请稍后重试')
    expect(errorMessage({ kind: 'local' })).toBe('服务暂不可用，请稍后重试')
    expect(errorMessage({ kind: 'api', status: 403, code: 'FORBIDDEN' })).toBe('当前操作不可用')
    expect(errorMessage({ kind: 'api', status: 400, code: 'VALIDATION_FAILED' })).toBe('请检查填写内容后重试')
    expect(errorMessage({ kind: 'api', status: 409, code: 'IDEMPOTENCY_CONFLICT' })).toBe('提交编号已占用，请重新提交')
    expect(errorMessage({ kind: 'api', status: 409, code: 'INVALID_TRANSITION' })).toBe('暂时无法完成操作，请稍后重试')
  })
})

describe('空数据与列表状态（BX-204）', () => {
  it('空列表返回 ready 空数组且没有更多数据', async () => {
    const { useContentList } = await import('../src/composables/useContentList')
    const list = useContentList(async () => ({
      data: [], requestId, meta: { page: 1, pageSize: 20, total: 0 },
    }))
    await list.refresh()
    expect(list.items.value).toEqual([])
    expect(list.initialLoading.value).toBe(false)
    expect(list.error.value).toBeUndefined()
    expect(list.hasMore.value).toBe(false)
  })

  it('空资源不产生错误态，详情请求 404 才进入错误态', async () => {
    const { useResource } = await import('../src/composables/useResource')
    const resource = useResource(async () => null)
    await resource.load()
    expect(resource.state.value).toEqual({ status: 'ready', data: null })
  })

  it('公开列表校验失败时返回 parse 错误而不是把空数据当成功', async () => {
    const transport = vi.fn<Transport>().mockResolvedValue({
      status: 200,
      data: { data: [], meta: { page: 1, pageSize: 20, total: -1 }, requestId },
    })
    await expect(api(transport).list({ type: 'news' })).rejects.toMatchObject({ kind: 'parse', requestId })
  })
})
