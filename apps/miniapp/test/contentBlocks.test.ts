import { describe, expect, it } from 'vitest'
import {
  blockKindLabel, blockLimits, normalizeImageSource, parseContentDocument,
  sanitizeFaq, sanitizeHeading, sanitizeImageGroup, sanitizeParagraph, sanitizeSchedule, sanitizeTable,
  sanitizeTimeline, type ContentBlock,
} from '../src/lib/contentBlocks'

const wrap = (blocks: unknown[]) => JSON.stringify({ version: 1, blocks })

describe('内容块协议解析', () => {
  it('纯文本正文保持纯文本，不进入块渲染', () => {
    const document = parseContentDocument('第一段\n<script>alert(1)</script>')
    expect(document).toEqual({ kind: 'text', text: '第一段\n<script>alert(1)</script>' })
  })

  it('空正文返回空文档；以 { 开头但非法 JSON 降级为纯文本', () => {
    expect(parseContentDocument('   ')).toEqual({ kind: 'empty' })
    expect(parseContentDocument('{ broken json')).toMatchObject({ kind: 'text' })
  })

  it('缺少 version/blocks 或 version 不为 1 时返回空文档而不是展示原始 JSON', () => {
    expect(parseContentDocument(JSON.stringify({ blocks: [] }))).toEqual({ kind: 'empty' })
    expect(parseContentDocument(JSON.stringify({ version: 2, blocks: [{ type: 'paragraph', text: 'x' }] })))
      .toEqual({ kind: 'empty' })
    expect(parseContentDocument(wrap([]))).toEqual({ kind: 'empty' })
  })

  it('七种块按类型解析，未知块和非对象块被安全丢弃', () => {
    const document = parseContentDocument(wrap([
      { type: 'paragraph', text: ' 正文 ' },
      { type: 'heading', level: 3, text: '小标题' },
      { type: 'timeline', title: '历程', items: [{ time: '2020', title: '建校' }, { title: '  ' }] },
      { type: 'faq', items: [{ question: '问题', answer: '答案' }] },
      { type: 'imageGroup', items: [{ src: 'https://example.invalid/a.png', alt: '图' }] },
      { type: 'table', columns: ['项目', '说明'], rows: [['学费', '待学校确认']] },
      { type: 'schedule', items: [{ date: '2026-09-01', title: '开学' }] },
      { type: 'video', src: 'https://example.invalid/x.mp4' },
      null,
      'not-a-block',
    ]))
    expect(document.kind).toBe('blocks')
    if (document.kind !== 'blocks') throw new Error('expected blocks')
    expect(document.blocks.map((block) => block.type)).toEqual([
      'paragraph', 'heading', 'timeline', 'faq', 'imageGroup', 'table', 'schedule',
    ])
    expect(document.blocks.map(blockKindLabel)).toEqual([
      '段落', '小标题', '时间轴', '问答', '图片组', '表格', '日程',
    ])
  })

  it('段落缺失、空白或非字符串文本时返回 null，超长文本按上限截断', () => {
    expect(sanitizeParagraph({})).toBeNull()
    expect(sanitizeParagraph({ text: '   ' })).toBeNull()
    expect(sanitizeParagraph({ text: 42 })).toBeNull()
    expect(sanitizeParagraph({ text: 'a'.repeat(blockLimits.paragraph + 10) })?.text)
      .toHaveLength(blockLimits.paragraph)
  })

  it('小标题层级只接受 2/3，其他层级按 2 处理', () => {
    expect(sanitizeHeading({ text: 'x', level: 2 })).toEqual({ type: 'heading', level: 2, text: 'x' })
    expect(sanitizeHeading({ text: 'x', level: 3 })).toEqual({ type: 'heading', level: 3, text: 'x' })
    expect(sanitizeHeading({ text: 'x', level: 1 })).toMatchObject({ level: 2 })
    expect(sanitizeHeading({ text: 'x', level: '3' })).toMatchObject({ level: 2 })
    expect(sanitizeHeading({ text: '  ' })).toBeNull()
  })

  it('时间轴/问答/日程空数组或全部无效条目时返回 null', () => {
    expect(sanitizeTimeline({ items: [] })).toBeNull()
    expect(sanitizeTimeline({ items: [{ title: ' ' }] })).toBeNull()
    expect(sanitizeFaq({ items: [{ question: '只有问题' }] })).toBeNull()
    expect(sanitizeFaq({ items: [{ question: '问题', answer: '' }] })).toBeNull()
    expect(sanitizeSchedule({ items: [{ title: '缺日期' }] })).toBeNull()
    expect(sanitizeSchedule({ items: [{ date: '2026-09-01', title: '开学', time: '08:00', location: '礼堂' }] }))
      .toMatchObject({ type: 'schedule' })
  })

  it('图片组只接受 https 与站内 /static/ 资源，非法协议被丢弃', () => {
    expect(normalizeImageSource('https://example.invalid/a.png')).toBe('https://example.invalid/a.png')
    expect(normalizeImageSource('/static/a.png')).toBe('/static/a.png')
    expect(normalizeImageSource('http://example.invalid/a.png')).toBeUndefined()
    expect(normalizeImageSource('javascript:alert(1)')).toBeUndefined()
    expect(normalizeImageSource('data:image/png;base64,AAAA')).toBeUndefined()
    expect(normalizeImageSource('  ')).toBeUndefined()

    const group = sanitizeImageGroup({
      items: [
        { src: 'javascript:alert(1)', alt: '坏图' },
        { src: 'https://example.invalid/ok.png' },
      ],
    })
    expect(group?.items).toEqual([{ src: 'https://example.invalid/ok.png', alt: '' }])
    expect(sanitizeImageGroup({ items: [{ src: 'http://example.invalid/a.png' }] })).toBeNull()
  })

  it('表格要求至少两列，短行补空单元格，超长单元格截断', () => {
    expect(sanitizeTable({ columns: ['唯一列'], rows: [['x']] })).toBeNull()
    expect(sanitizeTable({ columns: ['项目'], rows: [] })).toBeNull()
    expect(sanitizeTable({ columns: ['项目', '说明'], rows: [] })).toBeNull()
    const table = sanitizeTable({ columns: ['项目', '说明'], rows: [['学费']] })
    expect(table?.rows).toEqual([['学费', '']])
    const wide = sanitizeTable({
      columns: ['项目', '说明'],
      rows: [['学费', 'x'.repeat(blockLimits.tableCell + 5)]],
    })
    expect(wide?.rows[0][1]).toHaveLength(blockLimits.tableCell)
    const tooManyColumns = sanitizeTable({
      columns: Array.from({ length: blockLimits.tableColumns + 2 }, (_, index) => `列${index}`),
      rows: [['a']],
    })
    expect(tooManyColumns?.columns).toHaveLength(blockLimits.tableColumns)
  })

  it('超出块数量上限时只解析前 200 块', () => {
    const blocks = Array.from({ length: blockLimits.blocks + 5 }, (_, index) => ({
      type: 'paragraph', text: `段落${index}`,
    }))
    const document = parseContentDocument(wrap(blocks))
    expect(document.kind).toBe('blocks')
    if (document.kind !== 'blocks') throw new Error('expected blocks')
    expect(document.blocks).toHaveLength(blockLimits.blocks)
  })

  it('全部块都非法时返回空文档，由页面显示安全降级文案', () => {
    expect(parseContentDocument(wrap([{ type: 'unknown' }, {}]))).toEqual({ kind: 'empty' })
  })

  it('块类型联合覆盖七种类型，便于编译期校验渲染器分派', () => {
    const types: Array<ContentBlock['type']> = [
      'paragraph', 'heading', 'timeline', 'faq', 'imageGroup', 'table', 'schedule',
    ]
    expect(new Set(types).size).toBe(7)
  })
})
