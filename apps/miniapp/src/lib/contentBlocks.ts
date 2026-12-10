/**
 * 受控内容块解析器（B 端候选协议 v1，等待 A 正式内容块 schema）。
 *
 * 背景：当前 `packages/contracts/openapi.yaml` 的 `PublicContent.body` 是普通字符串，
 * 尚未提供内容块字段。为不阻塞重点栏目深化，客户端先按下面的临时约定解析 `body`：
 *
 *   {"version":1,"blocks":[{"type":"paragraph","text":"..."}, ...]}
 *
 * 该约定只做“安全解析 + 类型化渲染”：不用 rich-text / v-html 执行任何 HTML；
 * 未知块、缺失字段、非法结构和空数组一律安全降级，不会让整页报错。
 * A 发布正式块契约后，本文件需要与契约对齐并重新生成类型。
 *
 * 协议与安全规则见 apps/miniapp/docs/内容块渲染协议-候选v1.md。
 */

export const blockLimits = {
  blocks: 200,
  paragraph: 5000,
  heading: 120,
  timelineItems: 100,
  faqItems: 100,
  imageItems: 24,
  tableColumns: 8,
  tableRows: 200,
  tableCell: 2000,
  scheduleItems: 200,
  shortText: 120,
} as const

export type ParagraphBlock = { type: 'paragraph'; text: string }
export type HeadingBlock = { type: 'heading'; level: 2 | 3; text: string }
export type TimelineItem = { time?: string; title: string; text?: string }
export type TimelineBlock = { type: 'timeline'; title?: string; items: TimelineItem[] }
export type FaqItem = { question: string; answer: string }
export type FaqBlock = { type: 'faq'; title?: string; items: FaqItem[] }
export type ImageItem = { src: string; alt: string; caption?: string }
export type ImageGroupBlock = { type: 'imageGroup'; title?: string; items: ImageItem[] }
export type TableBlock = { type: 'table'; title?: string; columns: string[]; rows: string[][] }
export type ScheduleItem = { date: string; title: string; time?: string; location?: string; note?: string }
export type ScheduleBlock = { type: 'schedule'; title?: string; items: ScheduleItem[] }

export type ContentBlock =
  | ParagraphBlock
  | HeadingBlock
  | TimelineBlock
  | FaqBlock
  | ImageGroupBlock
  | TableBlock
  | ScheduleBlock

export type ContentDocument =
  | { kind: 'text'; text: string }
  | { kind: 'blocks'; blocks: ContentBlock[] }
  | { kind: 'empty' }

type RecordValue = Record<string, unknown>

function asRecord(value: unknown): RecordValue | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as RecordValue : null
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function readText(value: unknown, limit: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  return text ? text.slice(0, limit) : undefined
}

function readShortText(value: unknown): string | undefined {
  return readText(value, blockLimits.shortText)
}

/**
 * 只接受 https 图片；其他协议（如 javascript:/data:/http:）直接丢弃，
 * SafeImage 组件也会再次校验，缺失时使用授权占位图。
 */
export function normalizeImageSource(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const src = value.trim()
  if (!src) return undefined
  if (/^https:\/\/[^\s]+$/i.test(src)) return src
  if (/^\/static\/[^\s]+$/i.test(src)) return src
  return undefined
}

export function sanitizeParagraph(raw: unknown): ParagraphBlock | null {
  const record = asRecord(raw)
  const text = readText(record?.text, blockLimits.paragraph)
  return text ? { type: 'paragraph', text } : null
}

export function sanitizeHeading(raw: unknown): HeadingBlock | null {
  const record = asRecord(raw)
  const text = readText(record?.text, blockLimits.heading)
  if (!text) return null
  return { type: 'heading', level: record?.level === 3 ? 3 : 2, text }
}

export function sanitizeTimeline(raw: unknown): TimelineBlock | null {
  const record = asRecord(raw)
  const items: TimelineItem[] = []
  for (const entry of asArray(record?.items).slice(0, blockLimits.timelineItems)) {
    const item = asRecord(entry)
    const title = readShortText(item?.title)
    if (!title) continue
    items.push({
      ...(readShortText(item?.time) ? { time: readShortText(item?.time) } : {}),
      title,
      ...(readText(item?.text, blockLimits.paragraph) ? { text: readText(item?.text, blockLimits.paragraph) } : {}),
    })
  }
  if (!items.length) return null
  return { type: 'timeline', ...(readShortText(record?.title) ? { title: readShortText(record?.title) } : {}), items }
}

export function sanitizeFaq(raw: unknown): FaqBlock | null {
  const record = asRecord(raw)
  const items: FaqItem[] = []
  for (const entry of asArray(record?.items).slice(0, blockLimits.faqItems)) {
    const item = asRecord(entry)
    const question = readShortText(item?.question)
    const answer = readText(item?.answer, blockLimits.paragraph)
    if (!question || !answer) continue
    items.push({ question, answer })
  }
  if (!items.length) return null
  return { type: 'faq', ...(readShortText(record?.title) ? { title: readShortText(record?.title) } : {}), items }
}

export function sanitizeImageGroup(raw: unknown): ImageGroupBlock | null {
  const record = asRecord(raw)
  const items: ImageItem[] = []
  for (const entry of asArray(record?.items).slice(0, blockLimits.imageItems)) {
    const item = asRecord(entry)
    const src = normalizeImageSource(item?.src)
    if (!src) continue
    items.push({
      src,
      alt: readShortText(item?.alt) ?? '',
      ...(readShortText(item?.caption) ? { caption: readShortText(item?.caption) } : {}),
    })
  }
  if (!items.length) return null
  return { type: 'imageGroup', ...(readShortText(record?.title) ? { title: readShortText(record?.title) } : {}), items }
}

export function sanitizeTable(raw: unknown): TableBlock | null {
  const record = asRecord(raw)
  const sourceColumns = asArray(record?.columns).slice(0, blockLimits.tableColumns)
    .map((column) => readShortText(column)).filter((column): column is string => Boolean(column))
  if (sourceColumns.length < 2) return null
  const rows: string[][] = []
  for (const entry of asArray(record?.rows).slice(0, blockLimits.tableRows)) {
    const cells = asArray(entry).slice(0, sourceColumns.length).map((cell) => readText(cell, blockLimits.tableCell) ?? '')
    if (!cells.length) continue
    while (cells.length < sourceColumns.length) cells.push('')
    rows.push(cells)
  }
  if (!rows.length) return null
  return {
    type: 'table',
    ...(readShortText(record?.title) ? { title: readShortText(record?.title) } : {}),
    columns: sourceColumns,
    rows,
  }
}

export function sanitizeSchedule(raw: unknown): ScheduleBlock | null {
  const record = asRecord(raw)
  const items: ScheduleItem[] = []
  for (const entry of asArray(record?.items).slice(0, blockLimits.scheduleItems)) {
    const item = asRecord(entry)
    const date = readShortText(item?.date)
    const title = readShortText(item?.title)
    if (!date || !title) continue
    items.push({
      date,
      title,
      ...(readShortText(item?.time) ? { time: readShortText(item?.time) } : {}),
      ...(readShortText(item?.location) ? { location: readShortText(item?.location) } : {}),
      ...(readShortText(item?.note) ? { note: readShortText(item?.note) } : {}),
    })
  }
  if (!items.length) return null
  return { type: 'schedule', ...(readShortText(record?.title) ? { title: readShortText(record?.title) } : {}), items }
}

export function sanitizeBlock(raw: unknown): ContentBlock | null {
  const record = asRecord(raw)
  if (!record) return null
  switch (record.type) {
    case 'paragraph': return sanitizeParagraph(raw)
    case 'heading': return sanitizeHeading(raw)
    case 'timeline': return sanitizeTimeline(raw)
    case 'faq': return sanitizeFaq(raw)
    case 'imageGroup': return sanitizeImageGroup(raw)
    case 'table': return sanitizeTable(raw)
    case 'schedule': return sanitizeSchedule(raw)
    default: return null
  }
}

/**
 * 解析正文：普通文本保持纯文本路径；只有满足临时块约定的 JSON 才会进入块渲染。
 * 任何异常都降级为纯文本或空文档，绝不把原始 JSON 直接展示给用户。
 */
export function parseContentDocument(body: unknown): ContentDocument {
  const text = typeof body === 'string' ? body : ''
  const trimmed = text.trim()
  if (!trimmed) return { kind: 'empty' }
  if (!trimmed.startsWith('{')) return { kind: 'text', text }
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return { kind: 'text', text }
  }
  const document = asRecord(parsed)
  if (!document || document.version !== 1 || !Array.isArray(document.blocks)) return { kind: 'empty' }
  const blocks: ContentBlock[] = []
  for (const raw of document.blocks.slice(0, blockLimits.blocks)) {
    const block = sanitizeBlock(raw)
    if (block) blocks.push(block)
  }
  return blocks.length ? { kind: 'blocks', blocks } : { kind: 'empty' }
}

/** 每页渲染用的标题与块类型，便于测试和无障碍朗读。 */
export function blockKindLabel(block: ContentBlock): string {
  switch (block.type) {
    case 'paragraph': return '段落'
    case 'heading': return '小标题'
    case 'timeline': return '时间轴'
    case 'faq': return '问答'
    case 'imageGroup': return '图片组'
    case 'table': return '表格'
    case 'schedule': return '日程'
  }
}
