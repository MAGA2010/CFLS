import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { bootstrapAdmin } from '@/bootstrap'
import { useSessionStore } from '@/stores/session'
import * as api from '@/api'
import { request } from '@/api/client'
import type { AdminContent } from '@/api/types'
import { E2E_PASSWORD, E2E_USERS, installBrowserFetch, startApi } from './harness'

let server: Awaited<ReturnType<typeof startApi>>
let browser: ReturnType<typeof installBrowserFetch>
let admin: ReturnType<typeof bootstrapAdmin>
const container = document.createElement('div')

beforeAll(async () => {
  server = await startApi()
  browser = installBrowserFetch()
  document.body.append(container)
  admin = bootstrapAdmin({ history: createMemoryHistory() })
  admin.app.mount(container)
  await admin.router.isReady()
})

afterAll(async () => {
  admin?.app.unmount()
  container.remove()
  browser?.restore()
  await server?.close()
})

function auditRows(): HTMLTableRowElement[] {
  return Array.from(container.querySelectorAll<HTMLTableRowElement>('tbody tr')).filter(row => row.cells.length === 6)
}

function idsOnScreen(): string[] {
  return auditRows().map(row => row.cells[5]!.title)
}

it('reconciles real saves against both audit pages and the filtered date range', async () => {
  const session = useSessionStore(admin.pinia)
  await session.login(E2E_USERS.admin, E2E_PASSWORD)
  let draft = await api.createContent({ type: 'news', category: 'updates', title: '合成审计稿', body: '初稿', isDemo: true })
  const successfulSaves = new Set<string>()
  for (let n = 1; n <= 21; n++) {
    const receipt = await request<AdminContent>(`/v1/admin/contents/${draft.id}`, {
      method: 'PATCH', body: { body: `合成修订 ${n}`, version: draft.version },
    })
    expect(receipt.requestId).toBeTruthy()
    successfulSaves.add(receipt.requestId!)
    draft = receipt.data
  }
  await admin.router.push('/audit')
  await vi.waitFor(() => expect(auditRows()).toHaveLength(20))
  const action = container.querySelector<HTMLSelectElement>('#filter-action')!
  action.value = 'content.update'
  action.dispatchEvent(new Event('change'))
  await vi.waitFor(() => expect(container.querySelector('.summary strong')?.textContent).toBe('21'))
  const firstPage = idsOnScreen()
  const next = Array.from(container.querySelectorAll('button')).find(button => button.textContent === '下一页')!
  next.click()
  await vi.waitFor(() => expect(auditRows()).toHaveLength(1))
  expect(new Set([...firstPage, ...idsOnScreen()])).toEqual(successfulSaves)

  const size = container.querySelector<HTMLSelectElement>('select[aria-label="每页条数"]')!
  size.value = '50'
  size.dispatchEvent(new Event('change'))
  await vi.waitFor(() => expect(auditRows()).toHaveLength(21))
  expect(admin.router.currentRoute.value.query).toEqual({ action: 'content.update', pageSize: '50' })
  for (const row of auditRows()) {
    expect(row.cells[0]!.textContent).toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(row.cells[1]!.textContent).toContain(E2E_USERS.admin)
    expect(row.cells[2]!.textContent).toBe('修改内容')
    expect(row.cells[3]!.querySelector('[title]')?.getAttribute('title')).toBe(draft.id)
    expect(row.cells[4]!.textContent).toBe('成功')
  }
  expect(new Set(idsOnScreen())).toEqual(successfulSaves)

  const to = container.querySelector<HTMLInputElement>('#filter-to')!
  to.value = '2000-01-01T00:00'
  to.dispatchEvent(new Event('change'))
  await vi.waitFor(() => expect(container.textContent).toContain('没有审计记录'))
  to.value = ''
  to.dispatchEvent(new Event('change'))
  await vi.waitFor(() => expect(new Set(idsOnScreen())).toEqual(successfulSaves))
})
