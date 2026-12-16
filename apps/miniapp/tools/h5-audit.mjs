#!/usr/bin/env node
// Zero-dependency H5 adaptation audit for the mini program.
//
// Drives the local H5 dev server with headless Chrome over the DevTools protocol
// (Node 22 global WebSocket, no extra dependencies) and records, for every
// page x viewport x scenario, the document scroll width, the elements that stick out
// of the viewport, the rendered text and a screenshot. Entries with a post-action
// (for example a retry that recovers from a blocked API) get a second screenshot with
// an `-after` suffix, taken once the action has run.
//
// Scope warning: this produces H5 evidence only. It does NOT verify the WeChat
// runtime, real devices, WeChat system font scaling, native sharing or
// wx.addPhoneCalendar, and H5 results must never be used as WeChat acceptance.
//
// Usage (from apps/miniapp):
//   node tools/h5-audit.mjs [--start-dev] [--out docs/evidence/h5-20261215]
//                           [--viewports 375,390]
//                           [--scenarios normal,long-title,no-image,empty,error]
//                           [--screenshots all|scenario|none] [--screenshot-format png|jpeg]
//                           [--base-url http://127.0.0.1:5174] [--api-url http://127.0.0.1:3000]
//                           [--origin http://127.0.0.1:5174] [--seed-file /tmp/cfls-b-seed.json]
//                           [--chrome /path/to/Chrome] [--cdp-port 9223]
//
// Requirements: a running synthetic API and, unless --start-dev is passed, a running
// H5 dev server. Scenarios that publish fixtures need the seed credentials file
// (CFLS_B_SEED_FILE); the script fails instead of silently skipping them.
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const miniappRoot = resolve(scriptDir, '..')
const repoRoot = resolve(scriptDir, '../../..')
const allScenarios = ['normal', 'long-title', 'no-image', 'empty', 'error']
const publishScenarios = ['long-title', 'no-image']
const viewportHeight = 844
const deviceScaleFactor = 2
const emptyCategoryCandidates = [
  ['school', 'head_message'],
  ['school', 'mission'],
  ['school', 'history'],
  ['school', 'faculty'],
  ['school', 'partnerships'],
  ['academics', 'foundation'],
  ['outcomes', 'counseling'],
  ['admissions', 'why_us'],
  ['campus', 'clubs'],
]

const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

function trimSlashes(value) {
  let end = value.length
  while (end > 0 && value.charAt(end - 1) === '/') end -= 1
  return value.slice(0, end)
}

function fail(message) {
  console.error('h5-audit: ' + message)
  process.exit(1)
}

function parseArgs(argv) {
  const options = {
    baseUrl: trimSlashes(process.env.CFLS_B_H5_URL || 'http://127.0.0.1:5174'),
    apiUrl: trimSlashes(process.env.CFLS_B_API_URL || 'http://127.0.0.1:3000'),
    origin: process.env.CFLS_B_ORIGIN || 'http://127.0.0.1:5174',
    out: 'docs/evidence/h5-20261215',
    viewports: [375, 390],
    scenarios: allScenarios.slice(),
    screenshots: 'all',
    screenshotFormat: 'png',
    seedFile: process.env.CFLS_B_SEED_FILE || '',
    chrome: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    // Chrome prints a random CDP port to stderr; some Windows Chrome/Edge builds
    // exit their launcher process early, so allow a fixed port and poll /json/version.
    cdpPort: Number(process.env.CFLS_H5_CDP_PORT || 0),
    startDev: false,
    help: false,
  }
  let index = 0
  while (index < argv.length) {
    const arg = argv[index]
    index += 1
    const value = () => {
      const next = argv[index]
      if (next === undefined) fail('missing value for ' + arg)
      index += 1
      return next
    }
    if (arg === '--help' || arg === '-h') options.help = true
    else if (arg === '--start-dev') options.startDev = true
    else if (arg === '--base-url') options.baseUrl = trimSlashes(value())
    else if (arg === '--api-url') options.apiUrl = trimSlashes(value())
    else if (arg === '--origin') options.origin = value()
    else if (arg === '--out') options.out = value()
    else if (arg === '--seed-file') options.seedFile = value()
    else if (arg === '--chrome') options.chrome = value()
    else if (arg === '--cdp-port') options.cdpPort = Number(value())
    else if (arg === '--viewports') {
      options.viewports = value().split(',').map((entry) => Number(entry.trim())).filter((entry) => Number.isInteger(entry) && entry > 0)
      if (options.viewports.length === 0) fail('--viewports needs at least one positive integer')
    } else if (arg === '--scenarios') {
      options.scenarios = value().split(',').map((entry) => entry.trim()).filter(Boolean)
      const unknown = options.scenarios.filter((entry) => !allScenarios.includes(entry))
      if (unknown.length > 0) fail('unknown scenario(s): ' + unknown.join(', '))
    } else if (arg === '--screenshots') {
      options.screenshots = value()
      if (!['all', 'scenario', 'none'].includes(options.screenshots)) fail('--screenshots must be all, scenario or none')
    } else if (arg === '--screenshot-format') {
      options.screenshotFormat = value()
      if (!['png', 'jpeg'].includes(options.screenshotFormat)) fail('--screenshot-format must be png or jpeg')
    } else fail('unknown argument: ' + arg)
  }
  if (!Number.isInteger(options.cdpPort) || options.cdpPort < 0 || options.cdpPort > 65535) {
    fail('--cdp-port must be an integer between 0 and 65535')
  }
  return options
}

function printUsage() {
  console.log('Usage: node tools/h5-audit.mjs [--start-dev] [--out <dir>] [--viewports 375,390]')
  console.log('                           [--scenarios normal,long-title,no-image,empty,error]')
  console.log('                           [--screenshots all|scenario|none] [--screenshot-format png|jpeg]')
  console.log('                           [--base-url <url>] [--api-url <url>] [--origin <url>]')
  console.log('                           [--seed-file <path>] [--chrome <path>] [--cdp-port <port>]')
  console.log('')
  console.log('H5 evidence only; the WeChat runtime, real devices and WeChat font scaling are not covered.')
}

async function probe(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
    return response.status
  } catch {
    return 0
  }
}

async function waitForHttp(url, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const status = await probe(url)
    if (status >= 200 && status < 400) return status
    await sleep(500)
  }
  fail(label + ' did not answer at ' + url + ' within ' + timeoutMs + 'ms')
}

function readSeedCredentials(seedFile) {
  if (!seedFile) fail('scenarios ' + publishScenarios.join('/') + ' need --seed-file or CFLS_B_SEED_FILE')
  if (!existsSync(seedFile)) fail('seed file not found: ' + seedFile)
  const raw = readFileSync(seedFile, 'utf8')
  const start = raw.indexOf('{')
  if (start < 0) fail('seed file has no JSON payload: ' + seedFile)
  const parsed = JSON.parse(raw.slice(start))
  const credentials = parsed.credentials
  if (!credentials || !credentials.editor || !credentials.reviewer) {
    fail('seed file must expose editor and reviewer credentials: ' + seedFile)
  }
  return credentials
}

async function createAdminSession(role, password, options) {
  const response = await fetch(options.apiUrl + '/v1/admin/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: options.origin },
    body: JSON.stringify({ username: 'demo-' + role, password }),
  })
  if (response.status !== 200) {
    const detail = (await response.text()).slice(0, 200)
    fail('admin login for ' + role + ' failed with HTTP ' + response.status + ': ' + detail +
      ' (the API limits logins to 5 per minute per IP and per username; restart the local API and retry)')
  }
  const payload = await response.json()
  const cookie = response.headers.getSetCookie().map((entry) => entry.split(';')[0]).join('; ')
  const headers = {
    Cookie: cookie,
    'X-CSRF-Token': String(payload.data.csrfToken),
    'Content-Type': 'application/json',
  }
  return async function request(path, expectedStatus, body) {
    const result = await fetch(options.apiUrl + path, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
    const text = await result.text()
    if (result.status !== expectedStatus) {
      throw new Error(path + ' expected HTTP ' + expectedStatus + ' but got ' + result.status + ': ' + text.slice(0, 200))
    }
    return text ? JSON.parse(text) : {}
  }
}

async function listPublic(options, query) {
  const url = options.apiUrl + '/v1/public/contents?' + new URLSearchParams(query).toString()
  const response = await fetch(url)
  if (response.status !== 200) throw new Error('public list failed with HTTP ' + response.status + ' for ' + url)
  return response.json()
}

async function publishFixture(sessions, draft) {
  const created = await sessions.editor('/v1/admin/contents', 201, {
    type: draft.type,
    category: draft.category,
    title: draft.title,
    summary: draft.summary,
    body: draft.body,
    isDemo: true,
  })
  const id = String(created.data.id)
  const path = '/v1/admin/contents/' + id
  const submitted = await sessions.editor(path + '/submit', 200, { version: Number(created.data.version) })
  const approved = await sessions.reviewer(path + '/approve', 200, { version: Number(submitted.data.version) })
  const published = await sessions.reviewer(path + '/publish', 200, { version: Number(approved.data.version) })
  return { id, version: Number(published.data.version), title: draft.title, type: draft.type, category: draft.category }
}

async function unpublishFixture(sessions, record) {
  await sessions.reviewer('/v1/admin/contents/' + record.id + '/unpublish', 200, { version: record.version })
}

function launchChrome(chromePath, userDataDir, cdpPort = 0) {
  const args = [
    '--headless=new',
    '--remote-debugging-port=' + cdpPort,
    '--user-data-dir=' + userDataDir,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    'about:blank',
  ]
  const child = spawn(chromePath, args, { stdio: ['ignore', 'ignore', 'pipe'] })
  return new Promise((resolvePromise, rejectPromise) => {
    let buffer = ''
    let settled = false
    const label = 'Chrome/Edge'
    const finish = (error, wsUrl) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) rejectPromise(error)
      else resolvePromise({ child, wsUrl })
    }
    const timer = setTimeout(() => {
      if (!settled) child.kill('SIGKILL')
      finish(new Error(label + ' did not expose a DevTools endpoint within 30s'))
    }, 30000)

    if (cdpPort > 0) {
      // Some Windows launchers exit immediately after spawning the real browser,
      // so the DevTools endpoint is the source of truth, not the child process.
      const poll = async () => {
        try {
          const response = await fetch('http://127.0.0.1:' + cdpPort + '/json/version', {
            signal: AbortSignal.timeout(2000),
          })
          if (response.ok) {
            const info = await response.json()
            if (typeof info.webSocketDebuggerUrl === 'string') {
              finish(null, info.webSocketDebuggerUrl)
              return
            }
          }
        } catch {
          // The browser has not bound the port yet.
        }
        if (Date.now() >= Date.parse(startedAt) + 30000) {
          if (!settled) child.kill('SIGKILL')
          finish(new Error(label + ' did not expose a DevTools endpoint on port ' + cdpPort + ' within 30s'))
          return
        }
        setTimeout(() => { void poll() }, 200)
      }
      const startedAt = new Date().toISOString()
      void poll()
      return
    }

    child.stderr.on('data', (chunk) => {
      buffer += String(chunk)
      const marker = 'DevTools listening on '
      const at = buffer.indexOf(marker)
      if (at >= 0) {
        finish(null, buffer.slice(at + marker.length).split('\n')[0].trim().split(' ')[0])
      }
    })
    child.on('exit', (code) => {
      if (!settled) child.kill('SIGKILL')
      finish(new Error(label + ' exited early with code ' + code + ': ' + buffer.slice(0, 400)))
    })
  })
}

class CdpClient {
  constructor(socket) {
    this.socket = socket
    this.nextId = 0
    this.pending = new Map()
    this.handlers = new Set()
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data))
      if (message.id !== undefined) {
        const entry = this.pending.get(message.id)
        if (!entry) return
        this.pending.delete(message.id)
        if (message.error) entry.reject(new Error(message.error.message || 'CDP error'))
        else entry.resolve(message.result)
        return
      }
      for (const handler of this.handlers) handler(message)
    })
  }

  send(method, params = {}, sessionId) {
    this.nextId += 1
    const id = this.nextId
    const payload = { id, method, params }
    if (sessionId) payload.sessionId = sessionId
    return new Promise((resolvePromise, rejectPromise) => {
      this.pending.set(id, { resolve: resolvePromise, reject: rejectPromise })
      this.socket.send(JSON.stringify(payload))
    })
  }

  on(handler) {
    this.handlers.add(handler)
    return () => this.handlers.delete(handler)
  }
}

async function evaluate(cdp, sessionId, source) {
  const result = await cdp.send('Runtime.evaluate', {
    expression: source,
    returnByValue: true,
    awaitPromise: true,
  }, sessionId)
  if (result.exceptionDetails) {
    const detail = result.exceptionDetails.exception ? result.exceptionDetails.exception.description : result.exceptionDetails.text
    throw new Error('page evaluation failed: ' + detail)
  }
  return result.result.value
}

// The three helpers below run inside the page; keep them free of outer references.
function pageReady(expect) {
  if (document.readyState !== 'complete') return false
  const text = document.body ? document.body.innerText : ''
  for (const needle of expect) if (text.indexOf(needle) < 0) return false
  return true
}

function measurePage() {
  const doc = document.documentElement
  const innerWidth = window.innerWidth
  const scrollWidth = Math.max(doc ? doc.scrollWidth : 0, document.body ? document.body.scrollWidth : 0)
  const offenders = []
  const visit = (node) => {
    for (const child of node.children) {
      const style = window.getComputedStyle(child)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = child.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) continue
      if (rect.right > innerWidth + 1) {
        let clipped = false
        let insideScrollContainer = false
        for (let parent = child.parentElement; parent; parent = parent.parentElement) {
          const overflowX = window.getComputedStyle(parent).overflowX
          if (overflowX === 'auto' || overflowX === 'scroll') {
            insideScrollContainer = true
            clipped = true
            break
          }
          if (overflowX === 'hidden') {
            clipped = true
            break
          }
        }
        const className = typeof child.className === 'string' ? child.className : ''
        offenders.push({
          tag: child.tagName.toLowerCase(),
          cls: className.split(' ').filter(Boolean).join(' '),
          right: Math.round(rect.right),
          clipped,
          insideScrollContainer,
        })
      }
      if (offenders.length < 40) visit(child)
    }
  }
  if (document.body) visit(document.body)
  const images = []
  for (const image of document.images) {
    images.push({ src: image.currentSrc || image.src, complete: image.complete, naturalWidth: image.naturalWidth })
  }
  const text = (document.body ? document.body.innerText : '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')
  return {
    innerWidth,
    scrollWidth,
    offenders,
    images,
    brokenImages: images.filter((image) => !image.complete || image.naturalWidth === 0).length,
    text: text.slice(0, 400),
    location: window.location.pathname + window.location.hash,
  }
}

function paintMetrics() {
  let firstContentfulPaint = null
  for (const entry of performance.getEntriesByType('paint')) {
    if (entry.name === 'first-contentful-paint') firstContentfulPaint = Math.round(entry.startTime)
  }
  const navigation = performance.getEntriesByType('navigation')[0]
  return {
    firstContentfulPaint,
    domContentLoaded: navigation ? Math.round(navigation.domContentLoadedEventEnd) : null,
    load: navigation ? Math.round(navigation.loadEventEnd) : null,
  }
}

function retryButton() {
  const button = document.querySelector('.error-state .app-button, .error-state button, .error-state uni-button')
  if (!button) return null
  button.scrollIntoView({ block: 'center' })
  const rect = button.getBoundingClientRect()
  return {
    x: Math.round(rect.left + rect.width / 2),
    y: Math.round(rect.top + rect.height / 2),
    text: (button.textContent || '').trim(),
  }
}

const readySource = (expect) => '(' + pageReady.toString() + ')(' + JSON.stringify(expect) + ')'
const measureSource = '(' + measurePage.toString() + ')()'
const paintSource = '(' + paintMetrics.toString() + ')()'
const retrySource = '(' + retryButton.toString() + ')()'

async function waitForPage(cdp, sessionId, expect, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  const source = readySource(expect)
  while (Date.now() < deadline) {
    if (await evaluate(cdp, sessionId, source)) return true
    await sleep(120)
  }
  return false
}

async function waitForNetworkIdle(tracker, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  let idleSince = 0
  while (Date.now() < deadline) {
    if (tracker.inFlight === 0) {
      if (idleSince === 0) idleSince = Date.now()
      if (Date.now() - idleSince >= 250) return
    } else idleSince = 0
    await sleep(60)
  }
}

function summarizeRequests(tracker, options) {
  const api = tracker.requests.filter((entry) => entry.url.indexOf(options.apiUrl + '/v1/') === 0)
  const byMethod = (method) => api.filter((entry) => entry.method === method).length
  return {
    total: tracker.requests.length,
    apiTotal: api.length,
    apiGet: byMethod('GET'),
    apiPost: byMethod('POST'),
    apiOptions: byMethod('OPTIONS'),
    apiPaths: api.map((entry) => entry.method + ' ' + entry.url.slice(options.apiUrl.length)).slice(0, 20),
  }
}

async function runEntry(context, entry, viewport) {
  const { cdp, sessionId, options } = context
  const tracker = { inFlight: 0, requests: [] }
  const stop = cdp.on((message) => {
    if (message.sessionId !== sessionId) return
    if (message.method === 'Network.requestWillBeSent') {
      tracker.inFlight += 1
      tracker.requests.push({ url: message.params.request.url, method: message.params.request.method })
    } else if (message.method === 'Network.loadingFinished' || message.method === 'Network.loadingFailed') {
      tracker.inFlight = Math.max(0, tracker.inFlight - 1)
    }
  })
  const record = {
    scenario: entry.scenario,
    page: entry.page,
    path: entry.path,
    viewport,
    expect: entry.expect,
    status: 'pass',
    notes: [],
  }
  try {
    await cdp.send('Network.setBlockedURLs', { urls: [] }, sessionId)
    await cdp.send('Page.navigate', { url: 'about:blank' }, sessionId)
    if (entry.blockApi) {
      await cdp.send('Network.setBlockedURLs', {
        urls: [options.apiUrl + '/v1/*', '*' + new URL(options.apiUrl).host + '*'],
      }, sessionId)
    }
    tracker.requests.length = 0
    tracker.inFlight = 0
    await cdp.send('Page.navigate', { url: options.baseUrl + '/#' + entry.path }, sessionId)
    const found = await waitForPage(cdp, sessionId, entry.expect, entry.timeoutMs || 20000)
    await waitForNetworkIdle(tracker, 6000)
    await sleep(200)
    const metrics = await evaluate(cdp, sessionId, measureSource)
    record.innerWidth = metrics.innerWidth
    record.scrollWidth = metrics.scrollWidth
    record.pageOverflow = metrics.scrollWidth > metrics.innerWidth
    record.offenders = metrics.offenders
    record.images = { total: metrics.images.length, broken: metrics.brokenImages }
    record.text = metrics.text
    record.location = metrics.location
    record.apiRequests = summarizeRequests(tracker, options)
    record.expectFound = found
    if (!found) {
      if (entry.optional) {
        record.status = 'skipped'
        record.notes.push(entry.optional)
      } else {
        record.status = 'fail'
        record.notes.push('expected text not rendered: ' + entry.expect.join(' / '))
      }
    }
    if (record.pageOverflow) {
      record.status = 'fail'
      record.notes.push('document scrollWidth ' + metrics.scrollWidth + ' exceeds innerWidth ' + metrics.innerWidth)
    }
    if (metrics.brokenImages > 0) {
      record.status = 'fail'
      record.notes.push(metrics.brokenImages + ' image(s) failed to load')
    }
    if (entry.forbid) {
      for (const needle of entry.forbid) {
        if (metrics.text.indexOf(needle) >= 0) {
          record.status = 'fail'
          record.notes.push('forbidden text rendered: ' + needle)
        }
      }
    }
    if (entry.expectNoApiRequests && record.apiRequests.apiTotal > 0) {
      record.status = 'fail'
      record.notes.push('expected no API request but saw ' + record.apiRequests.apiPaths.join(', '))
    }
    if (entry.home) {
      record.paint = await evaluate(cdp, sessionId, paintSource)
      record.homeBusinessRequests = record.apiRequests.apiGet
      if (record.apiRequests.apiGet !== entry.home) {
        record.status = 'fail'
        record.notes.push('home page issued ' + record.apiRequests.apiGet + ' business GET requests, budget is ' + entry.home)
      }
    }
    const wantScreenshot = options.screenshots === 'all' ||
      (options.screenshots === 'scenario' && entry.scenario !== 'normal')
    const capture = async (suffix) => {
      const shot = await cdp.send('Page.captureScreenshot', {
        format: options.screenshotFormat,
        ...(options.screenshotFormat === 'jpeg' ? { quality: 85 } : {}),
        captureBeyondViewport: false,
      }, sessionId)
      const name = 'cfls-h5-' + viewport + '-' + entry.scenario + '-' + entry.page + suffix + '.' +
        (options.screenshotFormat === 'jpeg' ? 'jpg' : 'png')
      writeFileSync(join(context.outDir, name), Buffer.from(shot.data, 'base64'))
      return name
    }
    // The screenshot must show the state the assertions were made against, so it is
    // captured before any post-action (for example the retry that recovers from a
    // blocked API) changes the page.
    if (wantScreenshot) record.screenshot = await capture('')
    if (entry.afterMeasure) {
      record.after = await entry.afterMeasure(context, record)
      if (record.after && record.after.ok === false) {
        record.status = 'fail'
        record.notes.push('post-action check failed: ' + (record.after.reason || 'unknown'))
      } else if (wantScreenshot && record.after) {
        record.after.screenshot = await capture('-after')
      }
    }
  } catch (error) {
    record.status = 'fail'
    record.notes.push('audit error: ' + (error instanceof Error ? error.message : String(error)))
  } finally {
    stop()
    await cdp.send('Network.setBlockedURLs', { urls: [] }, sessionId).catch(() => {})
  }
  return record
}

// The visible demo titles omit the synthetic prefix. Non-demo titles stay intact.
function visibleTitle({ title, isDemo }) {
  return isDemo ? title.replace(/^合成(?:新闻)?[：:]/, '') || title : title
}

function buildEntries(context) {
  const { baseline, fixtures, options } = context
  const entries = []
  const push = (scenario, entry) => entries.push({ scenario, ...entry })
  if (options.scenarios.includes('normal')) {
    push('normal', {
      page: 'home',
      path: '/pages/home/index',
      expect: ['国际部', '测试环境·合成数据', '成外印象', '最新发布', baseline.feedTitle],
      home: 1,
    })
    push('normal', { page: 'catalog', path: '/pages/catalog/index', expect: ['搜索标题或摘要', '课程体系'] })
    push('normal', { page: 'news-list', path: '/pages/news/list', expect: ['搜索内容', baseline.newsTitle] })
    push('normal', {
      page: 'news-detail',
      path: '/pages/news/detail?id=' + baseline.newsId,
      expect: ['新闻详情', baseline.newsTitle],
    })
    push('normal', {
      page: 'content-list',
      path: '/pages/content/list?type=admissions',
      expect: ['招生信息', baseline.admissionsTitle],
    })
    push('normal', {
      page: 'content-detail',
      path: '/pages/content/detail?id=' + baseline.admissionsId,
      expect: ['内容详情', baseline.admissionsTitle],
    })
    push('normal', { page: 'search', path: '/pages/search/index', expect: ['输入关键词开始搜索', '当前为客户端检索'] })
    push('normal', {
      page: 'search-result',
      path: '/pages/search/index?keyword=' + encodeURIComponent('合成'),
      expect: ['找到', '条相关内容', '已检查'],
    })
    push('normal', {
      page: 'student-union',
      path: '/pages/student-union/index',
      expect: ['学生会专区', baseline.unionTitle],
    })
    push('normal', { page: 'contact', path: '/pages/contact/index', expect: ['联系渠道', '待学校确认'] })
    push('normal', {
      page: 'inquiry-visit',
      path: '/pages/inquiry/index?kind=visit',
      expect: ['测试环境：仅可填写虚构信息', '提交测试咨询'],
      optional: 'inquiry page is not enabled in this dev server (VITE_INQUIRY_ENABLED must be true)',
    })
  }
  if (options.scenarios.includes('long-title') && fixtures.longNews && fixtures.longContent) {
    push('long-title', {
      page: 'news-list',
      path: '/pages/news/list',
      expect: ['搜索内容', fixtures.longToken],
    })
    push('long-title', {
      page: 'news-detail',
      path: '/pages/news/detail?id=' + fixtures.longNews.id,
      expect: ['新闻详情', fixtures.longToken],
    })
    push('long-title', {
      page: 'content-list',
      path: '/pages/content/list?type=' + fixtures.longContent.type + '&category=' + fixtures.longContent.category,
      expect: [fixtures.longContent.title.slice(0, 12), fixtures.longToken],
    })
    push('long-title', {
      page: 'content-detail',
      path: '/pages/content/detail?id=' + fixtures.longContent.id,
      expect: ['内容详情', fixtures.longToken],
    })
  }
  if (options.scenarios.includes('no-image') && fixtures.noImage) {
    push('no-image', {
      page: 'content-detail',
      path: '/pages/content/detail?id=' + fixtures.noImage.id,
      expect: ['内容详情', '无图巡检'],
      forbid: ['javascript:', '应被丢弃的图片组'],
    })
  }
  if (options.scenarios.includes('empty')) {
    if (fixtures.emptyCategory) {
      push('empty', {
        page: 'content-list-empty',
        path: '/pages/content/list?type=' + fixtures.emptyCategory[0] + '&category=' + fixtures.emptyCategory[1],
        expect: ['待学校确认', '学校发布资料后将在此展示。'],
      })
    }
    push('empty', {
      page: 'search-no-result',
      path: '/pages/search/index?keyword=' + encodeURIComponent(fixtures.emptyKeyword),
      expect: ['没有找到与'],
    })
  }
  if (options.scenarios.includes('error')) {
    push('error', {
      page: 'detail-404',
      path: '/pages/content/detail?id=' + randomUUID(),
      expect: ['内容不存在或已下架'],
    })
    push('error', {
      page: 'detail-invalid-id',
      path: '/pages/content/detail?id=not-a-uuid',
      expect: ['内容不存在或已下架'],
      expectNoApiRequests: true,
    })
    push('error', {
      page: 'news-list-network-error',
      path: '/pages/news/list',
      expect: ['网络不可用，请检查连接后重试'],
      blockApi: true,
      afterMeasure: async (ctx) => {
        const { cdp, sessionId } = ctx
        await cdp.send('Network.setBlockedURLs', { urls: [] }, sessionId)
        const button = await evaluate(cdp, sessionId, retrySource)
        if (!button) return { ok: false, reason: 'retry button not found in the error state' }
        for (const type of ['mousePressed', 'mouseReleased']) {
          await cdp.send('Input.dispatchMouseEvent', {
            type,
            x: button.x,
            y: button.y,
            button: 'left',
            clickCount: 1,
            pointerType: 'mouse',
          }, sessionId)
        }
        const recovered = await waitForPage(cdp, sessionId, ['搜索内容', ctx.baseline.newsTitle], 15000)
        const metrics = await evaluate(cdp, sessionId, measureSource)
        return {
          ok: recovered,
          clicked: button.text,
          recovered,
          reason: recovered ? undefined : 'retry did not restore the list',
          scrollWidth: metrics.scrollWidth,
          innerWidth: metrics.innerWidth,
        }
      },
    })
  }
  return entries
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    printUsage()
    return 0
  }
  if (!existsSync(options.chrome)) fail('Chrome binary not found: ' + options.chrome + ' (pass --chrome or CHROME_PATH)')

  const apiStatus = await probe(options.apiUrl + '/health/ready')
  if (apiStatus < 200 || apiStatus >= 400) {
    fail('synthetic API is not ready at ' + options.apiUrl + '/health/ready (HTTP ' + apiStatus + ')')
  }

  let devServer = null
  const h5Status = await probe(options.baseUrl + '/')
  if (h5Status >= 200 && h5Status < 400) {
    console.log('h5-audit: reusing the H5 dev server already answering at ' + options.baseUrl)
  } else if (options.startDev) {
    console.log('h5-audit: starting the H5 dev server (pnpm dev:h5)')
    devServer = spawn('pnpm', ['dev:h5'], {
      cwd: miniappRoot,
      detached: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        VITE_API_BASE_URL: options.apiUrl,
        VITE_API_MODE: 'api',
        VITE_INQUIRY_ENABLED: 'true',
      },
    })
    await waitForHttp(options.baseUrl + '/', 90000, 'H5 dev server')
  } else {
    fail('no H5 dev server at ' + options.baseUrl + '; start it (pnpm dev:h5 with VITE_INQUIRY_ENABLED=true) or pass --start-dev')
  }

  const outDir = resolve(miniappRoot, options.out)
  mkdirSync(outDir, { recursive: true })

  const needsPublish = options.scenarios.some((scenario) => publishScenarios.includes(scenario))
  let sessions = null
  if (needsPublish) {
    const credentials = readSeedCredentials(options.seedFile)
    sessions = {
      editor: await createAdminSession('editor', credentials.editor, options),
      reviewer: await createAdminSession('reviewer', credentials.reviewer, options),
    }
  }

  const baseline = {}
  // The parent home is one global reverse-chronological feed, so its first card
  // comes from the unfiltered public list, not from the news-only list.
  const feed = await listPublic(options, { page: 1, pageSize: 20 })
  if (!feed.data.length) fail('the synthetic API has no published content; seed it before auditing')
  baseline.feedTitle = visibleTitle(feed.data[0])
  const news = await listPublic(options, { type: 'news', page: 1, pageSize: 20 })
  if (!news.data.length) fail('the synthetic API has no published news; seed it before auditing')
  baseline.newsId = news.data[0].id
  baseline.newsTitle = visibleTitle(news.data[0])
  const admissions = await listPublic(options, { type: 'admissions', page: 1, pageSize: 20 })
  if (!admissions.data.length) fail('the synthetic API has no published admissions content; seed it before auditing')
  baseline.admissionsId = admissions.data[0].id
  baseline.admissionsTitle = visibleTitle(admissions.data[0])
  const union = await listPublic(options, { type: 'student_union', category: 'overview', page: 1, pageSize: 5 })
  if (!union.data.length) fail('the synthetic API has no published student union overview; seed it before auditing')
  baseline.unionTitle = visibleTitle(union.data[0])

  const fixtures = { longToken: 'LONGTOKEN' + 'X'.repeat(32), emptyKeyword: '巡检空结果' + randomUUID().slice(0, 8) }
  const published = []
  let browser = null
  let socket = null
  let cdp = null
  let userDataDir = null
  const records = []
  let report = null
  try {
    if (options.scenarios.includes('long-title')) {
      const filler = '合成超长标题用于验证换行与截断'
      const longTitle = ('长标题巡检 ' + fixtures.longToken + ' ' + filler.repeat(4)).slice(0, 120)
      const longSummary = ('长摘要巡检 ' + filler.repeat(20)).slice(0, 300)
      fixtures.longNews = await publishFixture(sessions, {
        type: 'news',
        category: 'updates',
        title: longTitle,
        summary: longSummary,
        body: '长标题与长摘要巡检正文。',
      })
      published.push(fixtures.longNews)
      fixtures.longContent = await publishFixture(sessions, {
        type: 'campus',
        category: 'clubs',
        title: ('长标题巡检 ' + fixtures.longToken + ' ' + filler.repeat(4)).slice(0, 120),
        summary: longSummary,
        body: '长标题与长摘要巡检正文。',
      })
      published.push(fixtures.longContent)
    }
    if (options.scenarios.includes('no-image')) {
      const body = JSON.stringify({
        version: 1,
        blocks: [
          { type: 'heading', level: 2, text: '无图巡检' },
          { type: 'paragraph', text: '本条内容不含任何可用图片，用于验证无图场景的排版与占位。' },
          {
            type: 'imageGroup',
            title: '应被丢弃的图片组',
            items: [
              { src: 'javascript:alert(1)', alt: '非法图源' },
              { src: 'http://example.invalid/plain-http.jpg', alt: '非 https 图源' },
              { src: 'data:image/png;base64,AAAA', alt: 'data 图源' },
            ],
          },
          { type: 'table', columns: ['项目', '说明'], rows: [['无图', '详情页使用授权占位图']] },
        ],
      })
      fixtures.noImage = await publishFixture(sessions, {
        type: 'outcomes',
        category: 'counseling',
        title: '无图巡检 ' + randomUUID().slice(0, 8),
        summary: '无图巡检摘要',
        body,
      })
      published.push(fixtures.noImage)
    }
    if (options.scenarios.includes('empty')) {
      for (const candidate of emptyCategoryCandidates) {
        const listed = await listPublic(options, {
          type: candidate[0],
          category: candidate[1],
          page: 1,
          pageSize: 20,
        })
        if (listed.meta.total === 0) {
          fixtures.emptyCategory = candidate
          break
        }
      }
      if (!fixtures.emptyCategory) {
        console.log('h5-audit: no empty catalog category left; the empty list page will not be audited')
      }
    }

    mkdirSync(join(repoRoot, '.tmp'), { recursive: true })
    userDataDir = mkdtempSync(join(repoRoot, '.tmp', 'h5-audit-chrome-'))
    browser = await launchChrome(options.chrome, userDataDir, options.cdpPort)
    const version = await (await fetch('http://127.0.0.1:' + new URL(browser.wsUrl).port + '/json/version')).json()
    socket = new WebSocket(browser.wsUrl)
    await new Promise((resolvePromise, rejectPromise) => {
      socket.addEventListener('open', () => resolvePromise(), { once: true })
      socket.addEventListener('error', () => rejectPromise(new Error('CDP socket failed to open')), { once: true })
    })
    cdp = new CdpClient(socket)
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
    await cdp.send('Page.enable', {}, sessionId)
    await cdp.send('Network.enable', {}, sessionId)
    await cdp.send('Runtime.enable', {}, sessionId)

    const context = { cdp, sessionId, options, outDir, baseline, fixtures }
    const entries = buildEntries(context)
    if (entries.length === 0) fail('no audit entries selected')
    console.log('h5-audit: ' + entries.length + ' entries x ' + options.viewports.length + ' viewport(s)')
    for (const viewport of options.viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: viewport,
        height: viewportHeight,
        deviceScaleFactor,
        mobile: true,
      }, sessionId)
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, sessionId)
      for (const entry of entries) {
        const record = await runEntry(context, entry, viewport)
        records.push(record)
        const detail = record.status === 'pass'
          ? 'scrollWidth ' + record.scrollWidth + '/' + record.innerWidth + ', offenders ' + record.offenders.length
          : record.notes.join('; ')
        console.log('[' + viewport + '] ' + record.scenario.padEnd(10) + ' ' + record.page.padEnd(24) +
          record.status.toUpperCase().padEnd(7) + detail)
      }
    }

    const failed = records.filter((record) => record.status === 'fail')
    const skipped = records.filter((record) => record.status === 'skipped')
    report = {
      tool: 'apps/miniapp/tools/h5-audit.mjs',
      capturedAt: new Date().toISOString(),
      git: {
        commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim(),
        branch: execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim(),
      },
      environment: {
        h5: options.baseUrl + ' (vite dev server, unminified; NOT the WeChat production package)',
        api: options.apiUrl + ' (local synthetic API on PGlite, a Postgres 16 compatible layer, not a native PostgreSQL 16 server)',
        browser: version.Browser,
        node: process.version,
        viewports: options.viewports.map((width) => ({
          width,
          height: viewportHeight,
          deviceScaleFactor,
          mobile: true,
        })),
        screenshotFormat: options.screenshots === 'none' ? 'none' : options.screenshotFormat,
        scenarios: options.scenarios,
      },
      fixtures: {
        longTitle: fixtures.longNews ? { id: fixtures.longNews.id, title: fixtures.longNews.title } : null,
        longContent: fixtures.longContent ? { id: fixtures.longContent.id, title: fixtures.longContent.title } : null,
        noImage: fixtures.noImage ? { id: fixtures.noImage.id, title: fixtures.noImage.title } : null,
        emptyCategory: fixtures.emptyCategory || null,
        emptyKeyword: fixtures.emptyKeyword,
        cleanup: 'all published fixtures are unpublished in a finally block',
      },
      summary: {
        entries: records.length,
        passed: records.filter((record) => record.status === 'pass').length,
        failed: failed.length,
        skipped: skipped.length,
        pageOverflow: records.filter((record) => record.pageOverflow).map((record) => record.viewport + ' ' + record.scenario + ' ' + record.page),
        homeBusinessRequests: records
          .filter((record) => record.homeBusinessRequests !== undefined)
          .map((record) => ({ viewport: record.viewport, businessGet: record.homeBusinessRequests })),
      },
      notVerified: [
        'WeChat runtime (375px, system maximum font, first paint, native sharing, wx.addPhoneCalendar)',
        'Real devices and the WeChat developer tools simulator',
        'The H5 dev server is unminified; its timings do not represent the WeChat production package',
        'System font scaling: the font scale variable is only computed under MP-WEIXIN, so H5 always renders at scale 1',
      ],
      entries: records,
    }
    writeFileSync(join(outDir, 'cfls-h5-audit.json'), JSON.stringify(report, null, 2) + '\n')
    console.log('')
    console.log('h5-audit: wrote ' + join(outDir, 'cfls-h5-audit.json'))
    console.log('h5-audit: ' + report.summary.passed + ' passed, ' + report.summary.failed + ' failed, ' +
      report.summary.skipped + ' skipped')
    return failed.length > 0 ? 1 : 0
  } finally {
    if (cdp) await cdp.send('Browser.close').catch(() => {})
    if (socket) socket.close()
    if (browser) {
      browser.child.kill('SIGTERM')
      await sleep(500)
      if (browser.child.exitCode === null && browser.child.signalCode === null) browser.child.kill('SIGKILL')
    }
    if (userDataDir) {
      try {
        rmSync(userDataDir, { recursive: true, force: true })
      } catch {
        // a leftover Chrome profile under .tmp is harmless and gitignored
      }
    }
    if (sessions) {
      for (const record of published) {
        try {
          await unpublishFixture(sessions, record)
        } catch (error) {
          console.error('h5-audit: failed to unpublish fixture ' + record.id + ': ' +
            (error instanceof Error ? error.message : String(error)))
          process.exitCode = 1
        }
      }
    }
    if (devServer) {
      try {
        process.kill(-devServer.pid, 'SIGTERM')
      } catch {
        // the dev server may already be gone
      }
    }
  }
}

main().then((code) => {
  process.exitCode = code
}).catch((error) => {
  console.error('h5-audit: ' + (error instanceof Error ? error.message : String(error)))
  process.exitCode = 1
})
