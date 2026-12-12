import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import AuditPage from '@/pages/audit/index.vue'
import InquiryPage from '@/pages/inquiries/index.vue'
import HistoryPage from '@/pages/contents/history.vue'
import RouterHost from './RouterHost.vue'

const cases = [
  { path: '/audit', page: AuditPage, endpoint: '/v1/admin/audit-events', filter: { action: 'content.publish' },
    row: { id: 'audit-1', action: 'content.publish', result: 'success' } },
  { path: '/inquiries', page: InquiryPage, endpoint: '/v1/admin/inquiries', filter: { kind: 'visit' },
    row: { id: 'visit-1', kind: 'visit', testName: '合成记录', status: 'new' } },
  { path: '/contents/one/history', page: HistoryPage, endpoint: '/v1/admin/contents/one/revisions', filter: {},
    row: { id: 'revision-1', version: 1, snapshot: { title: '合成标题', body: '正文' } } },
] as const

afterEach(() => vi.unstubAllGlobals())

describe('page size in the read-only tables', () => {
  it.each(cases)('$path requests the selected size, resets the page and retains filters', async (sample) => {
    const queries: URLSearchParams[] = []
    vi.stubGlobal('fetch', async (url: string) => {
      const request = new URL(url)
      if (request.pathname === '/v1/admin/contents/one') return Response.json({ data: { title: '合成标题' } })
      expect(request.pathname).toBe(sample.endpoint)
      queries.push(request.searchParams)
      return Response.json({ data: [sample.row], meta: { total: 120 } })
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/contents', name: 'contents', component: { render: () => null } },
        { path: sample.path.replace('/one/', '/:id/'), component: sample.page },
      ],
    })
    await router.push({ path: sample.path, query: { ...sample.filter, page: '2' } })
    const wrapper = mount(RouterHost, { global: { plugins: [createPinia(), router] } })
    try {
      await flushPromises()
      expect(Object.fromEntries(queries.at(-1)!)).toEqual({ ...sample.filter, page: '2', pageSize: '20' })
      await wrapper.get('select[aria-label="每页条数"]').setValue('50')
      await flushPromises()
      expect(router.currentRoute.value.query).toEqual({ ...sample.filter, pageSize: '50' })
      expect(Object.fromEntries(queries.at(-1)!)).toEqual({ ...sample.filter, page: '1', pageSize: '50' })
      const next = wrapper.findAll('button').find((button) => button.text() === '下一页')!
      await next.trigger('click')
      await flushPromises()
      expect(Object.fromEntries(queries.at(-1)!)).toEqual({ ...sample.filter, page: '2', pageSize: '50' })
    } finally {
      wrapper.unmount()
    }
  })
})
