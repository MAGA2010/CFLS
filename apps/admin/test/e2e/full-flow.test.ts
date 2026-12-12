/**
 * End-to-end: the demo path the issue asks for, driven through the real UI.
 *
 *   登录 → 新建草稿 → 送审 → 换账号审核 → 发布 → 公开接口可见 → 下架 → 公开接口消失 → 修订历史
 *
 * Everything below goes through the browser entry point (`bootstrapAdmin`), the
 * real router guards, the real request client, real cookies and a real HTTP API
 * on loopback. Only the cookie jar is simulated — see `harness.ts`.
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createMemoryHistory, type Router } from 'vue-router'
import * as api from '@/api'
import { currentCsrfToken } from '@/api/client'
import { bootstrapAdmin } from '@/bootstrap'
import { useSessionStore } from '@/stores/session'
import { E2E_ORIGIN, E2E_PASSWORD, E2E_USERS, installBrowserFetch, startApi, type BrowserFetch, type E2eServer } from './harness'

let server: E2eServer
let browser: BrowserFetch
let container: HTMLElement
let router: Router

const TITLE = '合成新闻：端到端演示稿'
const SUMMARY = '由端到端测试创建的合成摘要。'
const BODY = '第一段合成正文。\n第二段合成正文，用于验证纯文本换行。'

/** Waits until `check` is true, letting microtasks and timers run in between. */
async function waitFor(check: () => boolean, label: string, timeout = 10_000): Promise<void> {
  const started = Date.now()
  for (;;) {
    await flushPromises()
    if (check()) return
    if (Date.now() - started > timeout) {
      throw new Error(`Timed out waiting for ${label}. Current page: ${document.body.textContent?.slice(0, 400)}`)
    }
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
}

function text(): string {
  return document.body.textContent ?? ''
}

function buttonByText(label: string, scope: ParentNode = document): HTMLButtonElement | undefined {
  return Array.from(scope.querySelectorAll('button')).find((button) => button.textContent?.trim() === label)
}

function linkByText(label: string): HTMLAnchorElement | undefined {
  return Array.from(document.querySelectorAll('a')).find((link) => link.textContent?.trim() === label)
}

function requireButton(label: string, scope: ParentNode = document): HTMLButtonElement {
  const button = buttonByText(label, scope)
  if (!button) throw new Error(`Button "${label}" not found`)
  return button
}

/**
 * Finds a dialog by its heading.
 *
 * Teleport order is not render order — the shared confirm dialog is created at
 * app mount, so it sits before page dialogs in the DOM even when it opens later.
 * Matching on the title is the only reliable way to pick the right one.
 */
function panelByTitle(title: string): HTMLElement | null {
  const panels = Array.from(document.querySelectorAll<HTMLElement>('.overlay .panel'))
  return panels.find((panel) => panel.querySelector('.panel-title')?.textContent?.trim() === title) ?? null
}

function inquiryDialog(): HTMLElement | null {
  return panelByTitle('测试咨询详情')
}

async function goto(path: string): Promise<void> {
  await router.push(path)
  await flushPromises()
}

async function fill(element: HTMLInputElement | HTMLTextAreaElement, value: string): Promise<void> {
  element.value = value
  element.dispatchEvent(new Event('input'))
  await flushPromises()
}

async function choose(select: HTMLSelectElement, value: string): Promise<void> {
  select.value = value
  select.dispatchEvent(new Event('change'))
  await flushPromises()
}

async function signIn(username: string): Promise<void> {
  await waitFor(() => Boolean(document.querySelector('#username')), 'the login form')
  await fill(document.querySelector<HTMLInputElement>('#username')!, username)
  await fill(document.querySelector<HTMLInputElement>('#password')!, E2E_PASSWORD)
  document.querySelector('form.form')!.dispatchEvent(new Event('submit'))
  await waitFor(() => !document.querySelector('#username'), `login as ${username}`)
}

async function signOut(): Promise<void> {
  requireButton('退出').click()
  await waitFor(() => Boolean(panelByTitle('退出登录？')), 'the logout confirmation')
  requireButton('退出', panelByTitle('退出登录？')!).click()
  await waitFor(() => Boolean(document.querySelector('#username')), 'the login page after logout')
}

/** Public endpoint: what the mini program would see, with no admin session. */
async function publicIds(): Promise<string[]> {
  const response = await fetch(`${server.url}/v1/public/contents?pageSize=100`)
  expect(response.status).toBe(200)
  const payload = (await response.json()) as { data: Array<{ id: string }> }
  return payload.data.map((item) => item.id)
}

beforeAll(async () => {
  server = await startApi()
  browser = installBrowserFetch()
  container = document.createElement('div')
  container.id = 'app'
  document.body.append(container)

  const { app, router: appRouter } = bootstrapAdmin({ history: createMemoryHistory() })
  router = appRouter
  app.mount(container)
  await router.isReady()
})

afterAll(async () => {
  browser.restore()
  document.body.innerHTML = ''
  await server.close()
})

describe('content workflow across two accounts', () => {
  it('walks a draft from creation to published to withdrawn, through the real UI', async () => {
    // ---- 1. an anonymous visitor lands on the login page -------------------
    await waitFor(() => Boolean(document.querySelector('#username')), 'the login page')
    expect(window.location.origin).toBe(E2E_ORIGIN)

    // Keyboard baseline: every input has a label pointing at it.
    expect(document.querySelector('label[for="username"]')).not.toBeNull()
    expect(document.querySelector('label[for="password"]')).not.toBeNull()

    // ---- 2. editor signs in ------------------------------------------------
    await signIn(E2E_USERS.editor)
    const session = useSessionStore()
    expect(session.user?.username).toBe(E2E_USERS.editor)
    expect(session.roles).toEqual(['editor'])

    await waitFor(() => text().includes('内容列表'), 'the content list')
    // The editor only sees their own content, and there is none yet.
    await waitFor(() => text().includes('还没有内容'), 'the empty state')
    expect(text()).toContain('列表只显示由你创建的内容')

    // ---- 3. create a draft -------------------------------------------------
    linkByText('新建内容')!.click()
    await waitFor(() => Boolean(document.querySelector('#field-type')), 'the editor')

    await choose(document.querySelector<HTMLSelectElement>('#field-type')!, 'news')
    await choose(document.querySelector<HTMLSelectElement>('#field-category')!, 'updates')
    await fill(document.querySelector<HTMLInputElement>('#field-title')!, TITLE)
    await fill(document.querySelector<HTMLTextAreaElement>('#field-summary')!, SUMMARY)
    await fill(document.querySelector<HTMLTextAreaElement>('textarea.body')!, BODY)

    requireButton('保存').click()
    await waitFor(() => text().includes('草稿') && text().includes('v1'), 'the saved draft')
    await waitFor(() => currentPath() !== '/contents/new', 'the edit route after create')
    const contentId = currentContentId()
    expect(contentId).toMatch(/^[0-9a-f-]{36}$/)

    // The plain-text preview must not execute markup.
    await fill(document.querySelector<HTMLTextAreaElement>('textarea.body')!, '<img src=x onerror=alert(1)>')
    requireButton('预览').click()
    await waitFor(() => Boolean(document.querySelector('.preview')), 'the preview block')
    expect(document.querySelector('.preview')!.querySelector('img')).toBeNull()
    await fill(document.querySelector<HTMLTextAreaElement>('textarea.body')!, BODY)
    requireButton('保存').click()
    await waitFor(() => text().includes('v2'), 'the second save')

    // ---- 4. submit for review ---------------------------------------------
    requireButton('送审').click()
    await waitFor(() => text().includes('待审核'), 'the pending-review status')
    expect(text()).toContain('作者不能审核自己的内容')
    expect(buttonByText('通过')).toBeUndefined()

    // ---- 5. switch accounts ------------------------------------------------
    await signOut()
    expect(document.querySelector('#username')).not.toBeNull()
    // Signing out must not leave the previous identity behind.
    expect(useSessionStore().user).toBeNull()

    await signIn(E2E_USERS.reviewer)
    await waitFor(() => text().includes(TITLE), 'the reviewer list')

    // ---- 6. reviewer opens it read-only and approves ----------------------
    linkByText(TITLE)!.click()
    await waitFor(() => text().includes('只读视图'), 'the read-only review view')
    await waitFor(() => Boolean(document.querySelector('textarea.body')), 'the loaded body')
    expect(document.querySelector<HTMLTextAreaElement>('textarea.body')!.disabled).toBe(true)
    expect(document.querySelector<HTMLTextAreaElement>('textarea.body')!.value).toContain('第一段合成正文')

    requireButton('通过').click()
    await waitFor(() => text().includes('已通过'), 'the approved status')

    // ---- 7. publish, with a confirmation dialog ---------------------------
    requireButton('发布').click()
    await waitFor(() => Boolean(panelByTitle('确认发布这篇内容？')), 'the publish confirmation')
    // Focus starts inside the dialog and cannot tab out of it.
    expect(panelByTitle('确认发布这篇内容？')!.contains(document.activeElement)).toBe(true)

    requireButton('确认发布', panelByTitle('确认发布这篇内容？')!).click()
    await waitFor(() => Boolean(panelByTitle('已发布')), 'the published dialog')
    const published = panelByTitle('已发布')!
    expect(published.textContent).toContain('内容编号')
    expect(published.textContent).toContain(contentId)
    expect(published.textContent).not.toContain('—')

    // ---- 8. the mini program can see it -----------------------------------
    expect(await publicIds()).toContain(contentId)

    // Escape closes the dialog (keyboard reachability).
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await waitFor(() => !panelByTitle('已发布'), 'the dialog to close on Escape')

    // ---- 9. withdraw it ----------------------------------------------------
    requireButton('下架').click()
    await waitFor(() => Boolean(panelByTitle('确认下架这篇内容？')), 'the unpublish confirmation')
    requireButton('确认下架', panelByTitle('确认下架这篇内容？')!).click()
    await waitFor(() => text().includes('草稿'), 'the withdrawn status')
    expect(await publicIds()).not.toContain(contentId)

    // ---- 10. revision history ---------------------------------------------
    linkByText('修订历史')!.click()
    await waitFor(() => text().includes('修订历史 · '), 'the history page')
    await waitFor(() => text().includes('v6'), 'the newest revision')
    // create, second save, submit, approve, publish, withdraw = six snapshots,
    // newest first.
    const versions = Array.from(document.querySelectorAll('td.mono')).map((cell) => cell.textContent?.trim())
    expect(versions).toEqual(['v6', 'v5', 'v4', 'v3', 'v2', 'v1'])
    // Each row carries a snapshot summary rather than the body itself.
    expect(text()).toMatch(/合成新闻：端到端演示稿\s*[1-9]\d*\s*字/)
    expect(text()).toContain('共 6 条')
  })

  it('surfaces a real 409 and lets the author keep their edit or load the latest', async () => {
    await signOut()
    await signIn(E2E_USERS.editor)
    await waitFor(() => text().includes('内容列表'), 'the content list')

    linkByText('新建内容')!.click()
    await waitFor(() => Boolean(document.querySelector('#field-type')), 'the editor')
    await choose(document.querySelector<HTMLSelectElement>('#field-type')!, 'news')
    await choose(document.querySelector<HTMLSelectElement>('#field-category')!, 'updates')
    await fill(document.querySelector<HTMLInputElement>('#field-title')!, '合成新闻：冲突用例')
    await fill(document.querySelector<HTMLTextAreaElement>('textarea.body')!, '冲突用例的正文。')
    requireButton('保存').click()
    await waitFor(() => text().includes('草稿') && text().includes('v1'), 'the saved draft')
    const id = currentContentId()

    // Another tab (same author) saves first, so the open page is now stale.
    const fromOtherTab = await api.updateContent(id, {
      type: 'news',
      category: 'updates',
      title: '另一处修改后的标题',
      body: '另一处修改后的正文。',
      version: 1,
    })
    expect(fromOtherTab.version).toBe(2)

    await fill(document.querySelector<HTMLInputElement>('#field-title')!, '我的修改')
    requireButton('保存').click()
    await waitFor(() => Boolean(panelByTitle('内容已被他人修改')), 'the conflict dialog')
    const conflict = panelByTitle('内容已被他人修改')!
    expect(conflict.textContent).toContain('v1')
    expect(conflict.textContent).toContain('v2')
    // The typed input survives the conflict.
    expect(document.querySelector<HTMLInputElement>('#field-title')!.value).toBe('我的修改')

    // "Later" keeps the page as-is.
    requireButton('稍后处理', conflict).click()
    await waitFor(() => !panelByTitle('内容已被他人修改'), 'the conflict dialog to close')
    expect(document.querySelector<HTMLInputElement>('#field-title')!.value).toBe('我的修改')

    // Save again, then take the "load latest" branch.
    requireButton('保存').click()
    await waitFor(() => Boolean(panelByTitle('内容已被他人修改')), 'the conflict dialog again')
    requireButton('加载最新版本', panelByTitle('内容已被他人修改')!).click()
    await waitFor(() => Boolean(panelByTitle('加载最新版本？')), 'the load confirmation')
    requireButton('加载最新', panelByTitle('加载最新版本？')!).click()
    await waitFor(
      () => document.querySelector<HTMLInputElement>('#field-title')?.value === '另一处修改后的标题',
      'the server title after loading the latest version',
    )
  })

  it('blocks pages by role and returns to the requested page after a 401', async () => {
    // An editor may not open the audit page even by typing the URL.
    await goto('/audit')
    await waitFor(() => text().includes('当前账号无此权限'), 'the 403 page')
    expect(text()).toContain('403')
    expect(router.currentRoute.value.name).toBe('forbidden')
    expect(router.currentRoute.value.query.from).toBe('/audit')

    // Revoke the session server-side, the way an expiry would.
    const revoke = await fetch(`${server.url}/v1/admin/sessions/current`, {
      method: 'DELETE',
      headers: { 'x-csrf-token': currentCsrfToken() },
    })
    expect(revoke.status).toBe(204)

    // The next API call answers 401; the app must return to login and remember
    // where the user was.
    await goto('/contents')
    await waitFor(() => Boolean(document.querySelector('#username')), 'the login page after 401')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/contents')

    await signIn(E2E_USERS.admin)
    await waitFor(() => text().includes('内容列表'), 'the redirect target after signing back in')
    expect(router.currentRoute.value.path).toBe('/contents')
    expect(text()).toContain('审计记录')
  })

  it('lets admissions read a public test submission and clears it on account switch', async () => {
    if (useSessionStore().isAuthenticated) await signOut()
    const message = '合成留言：请介绍校园参观安排。'
    const response = await fetch(`${server.url}/v1/public/test-inquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() },
      body: JSON.stringify({
        kind: 'visit', testName: '合成参观者', testContact: 'visitor@example.invalid', message, isTest: true,
      }),
    })
    expect(response.status).toBe(201)
    const { data } = await response.json() as { data: { id: string } }
    await goto('/')
    await signIn(E2E_USERS.admissions)
    await waitFor(() => router.currentRoute.value.name === 'inquiries', 'the admissions landing page')
    await goto('/login')
    expect(router.currentRoute.value.name).toBe('inquiries')
    await waitFor(() => text().includes('合成参观者'), 'the submitted visit')
    const kind = document.querySelector<HTMLSelectElement>('#filter-kind')!
    await choose(kind, 'consultation')
    await waitFor(() => text().includes('还没有测试咨询'), 'the empty consultation filter')
    await choose(kind, 'visit')
    await waitFor(() => text().includes('合成参观者'), 'the visit filter')
    const trigger = requireButton('查看')
    trigger.focus()
    trigger.click()

    await waitFor(() => Boolean(inquiryDialog()?.textContent?.includes(data.id)), 'the matching inquiry receipt')
    expect(inquiryDialog()!.textContent).toContain(message)
    expect(inquiryDialog()!.contains(document.activeElement)).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await waitFor(() => !inquiryDialog(), 'closing the inquiry with Escape')
    expect(document.activeElement).toBe(trigger)

    // Hold a real response until after the operator dismisses the drawer.
    const getInquiry = api.getInquiry
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    const delayed = vi.spyOn(api, 'getInquiry').mockImplementationOnce(async (id) => {
      const record = await getInquiry(id)
      await gate
      return record
    })
    try {
      trigger.click()
      await waitFor(() => Boolean(inquiryDialog()), 'the loading drawer')
      requireButton('关闭', inquiryDialog()!).click()
      release()
      await delayed.mock.results[0]!.value
      await flushPromises()
      expect(inquiryDialog()).toBeNull()
    } finally {
      release()
      delayed.mockRestore()
    }

    await signOut()
    await signIn(E2E_USERS.editor)
    await goto('/inquiries')
    await waitFor(() => router.currentRoute.value.name === 'forbidden', 'the inquiry role guard')
    expect(text()).not.toContain('合成参观者')
    expect(text()).not.toContain(message)
    const denied = await fetch(`${server.url}/v1/admin/inquiries/${data.id}`)
    expect(denied.status).toBe(403)
  })

})

function currentContentId(): string {
  expect(useSessionStore().isAuthenticated).toBe(true)
  const id = router.currentRoute.value.params.id
  return typeof id === 'string' ? id : ''
}

function currentPath(): string {
  return router.currentRoute.value.fullPath
}
