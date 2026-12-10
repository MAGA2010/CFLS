import { describe, expect, it } from 'vitest'
import {
  buildMonthGrid,
  daysInMonth,
  extractScheduleItems,
  formatItemCopy,
  groupItemsByDate,
  monthLabel,
  parseDateKey,
  shiftMonth,
  sortItems,
  todayKey,
  weekdayLabels,
  type CalendarItem,
} from '../src/lib/calendar'
import { addScheduleToPhoneCalendar, toStartTimestamp, type CalendarPlatform } from '../src/lib/phoneCalendar'
import { parseContentDocument } from '../src/lib/contentBlocks'

const item = (overrides: Partial<CalendarItem> = {}): CalendarItem => ({
  date: '2026-12-20',
  title: '合成日程',
  ...overrides,
})

describe('parseDateKey', () => {
  it('接受合法的 YYYY-MM-DD', () => {
    expect(parseDateKey('2026-12-31')).toEqual({ year: 2026, month: 12, day: 31 })
    expect(parseDateKey(' 2028-02-29 ')).toEqual({ year: 2028, month: 2, day: 29 })
  })

  it('拒绝非法日期与非字符串', () => {
    expect(parseDateKey('2026-13-01')).toBeNull()
    expect(parseDateKey('2026-02-30')).toBeNull()
    expect(parseDateKey('2027-02-29')).toBeNull()
    expect(parseDateKey('2026-12-1')).toBeNull()
    expect(parseDateKey('')).toBeNull()
    expect(parseDateKey(undefined)).toBeNull()
    expect(parseDateKey(20261231)).toBeNull()
  })
})

describe('daysInMonth', () => {
  it('处理闰年与平年', () => {
    expect(daysInMonth(2028, 2)).toBe(29)
    expect(daysInMonth(2027, 2)).toBe(28)
    expect(daysInMonth(2026, 4)).toBe(30)
    expect(daysInMonth(2026, 12)).toBe(31)
  })
})

describe('buildMonthGrid', () => {
  it('以周一为第一列，非本月日期用 null 占位', () => {
    // 2026-12-01 是周二，因此第一周为 [null, 1, 2, 3, 4, 5, 6]。
    const grid = buildMonthGrid(2026, 12)
    expect(grid[0]).toEqual([null, 1, 2, 3, 4, 5, 6])
    expect(grid.flat().filter((day) => day !== null)).toHaveLength(31)
    expect(grid.every((week) => week.length === 7)).toBe(true)
  })

  it('闰年二月完整包含 29 天', () => {
    const grid = buildMonthGrid(2028, 2)
    const days = grid.flat().filter((day): day is number => day !== null)
    expect(days).toHaveLength(29)
    expect(days.at(-1)).toBe(29)
  })

  it('对非 7 的整数倍天数补 null 使每周完整', () => {
    const grid = buildMonthGrid(2026, 6)
    expect(grid.every((week) => week.length === 7)).toBe(true)
    expect(grid.flat().filter((day) => day !== null)).toHaveLength(30)
  })
})

describe('monthLabel / shiftMonth / todayKey', () => {
  it('生成月份标题', () => {
    expect(monthLabel(2026, 12)).toBe('2026 年 12 月')
  })

  it('跨年前后移动月份', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 })
    expect(shiftMonth({ year: 2026, month: 6 }, 0)).toEqual({ year: 2026, month: 6 })
  })

  it('todayKey 使用本地时区并补零', () => {
    expect(todayKey(new Date(2026, 0, 5, 8, 0, 0))).toBe('2026-01-05')
  })

  it('星期标签从周一开始', () => {
    expect(weekdayLabels).toEqual(['一', '二', '三', '四', '五', '六', '日'])
  })
})

describe('extractScheduleItems', () => {
  const body = JSON.stringify({
    version: 1,
    blocks: [
      { type: 'paragraph', text: '正文' },
      { type: 'schedule', title: '第一学期', items: [{ date: '2026-12-20', title: '开放日', time: '09:30', location: '礼堂' }] },
      { type: 'unknown', foo: 'bar' },
      { type: 'schedule', items: [{ date: '2026-12-21', title: '期末周' }, { date: '非法日期', title: '应被忽略解析' }] },
    ],
  })

  it('从内容文档中提取所有日程条目', () => {
    const items = extractScheduleItems(parseContentDocument(body))
    expect(items).toHaveLength(3)
    expect(items[0]).toEqual({ date: '2026-12-20', title: '开放日', time: '09:30', location: '礼堂', note: undefined })
    expect(items[2]?.date).toBe('非法日期')
  })

  it('纯文本或空文档返回空数组', () => {
    expect(extractScheduleItems(parseContentDocument('普通正文'))).toEqual([])
    expect(extractScheduleItems(parseContentDocument(''))).toEqual([])
  })
})

describe('groupItemsByDate / sortItems / formatItemCopy', () => {
  it('按日期分组并丢弃非法日期', () => {
    // oxlint-disable-next-line unicorn/no-array-sort -- 仅测试排序断言
    const groups = groupItemsByDate([
      item({ date: '2026-12-20', title: 'A' }),
      item({ date: '2026-12-20', title: 'B' }),
      item({ date: '2026-12-21', title: 'C' }),
      item({ date: '2026-12-32', title: '非法' }),
    ])
    // oxlint-disable-next-line unicorn/no-array-sort -- 测试断言需要对副本排序
    expect([...groups.keys()].sort()).toEqual(['2026-12-20', '2026-12-21'])
    expect(groups.get('2026-12-20')).toHaveLength(2)
  })

  it('排序按日期升序，同一天按时间升序，缺时间排最后', () => {
    const sorted = sortItems([
      item({ date: '2026-12-21', title: '后' }),
      item({ date: '2026-12-20', title: '无时间' }),
      item({ date: '2026-12-20', title: '下午', time: '14:00' }),
      item({ date: '2026-12-20', title: '上午', time: '09:00' }),
    ])
    expect(sorted.map((entry) => entry.title)).toEqual(['上午', '下午', '无时间', '后'])
  })

  it('生成可复制的纯文本日程', () => {
    const text = formatItemCopy(item({ time: '09:30', location: '礼堂', note: '请提前十分钟入场' }))
    expect(text).toContain('2026-12-20 09:30 合成日程')
    expect(text).toContain('地点：礼堂')
    expect(text).toContain('备注：请提前十分钟入场')
    expect(text).toContain('测试环境合成数据')
  })
})

describe('toStartTimestamp', () => {
  it('把日期与时间转为本地时间戳', () => {
    const timestamp = toStartTimestamp(item({ date: '2026-12-20', time: '09:30' }))
    const expected = Math.floor(new Date(2026, 11, 20, 9, 30, 0, 0).getTime() / 1000)
    expect(timestamp).toBe(expected)
  })

  it('缺时间时按当天零点处理', () => {
    const timestamp = toStartTimestamp(item({ date: '2026-12-20' }))
    expect(timestamp).toBe(Math.floor(new Date(2026, 11, 20, 0, 0, 0, 0).getTime() / 1000))
  })

  it('非法日期或非法时间返回 null', () => {
    expect(toStartTimestamp(item({ date: '2026-02-30' }))).toBeNull()
    expect(toStartTimestamp(item({ time: '25:00' }))).toBeNull()
  })
})

describe('addScheduleToPhoneCalendar', () => {
  it('微信接口成功时视为已添加', async () => {
    const platform: CalendarPlatform = {
      addPhoneCalendar: (options) => {
        expect(options.startTime).toBeGreaterThan(0)
        expect(options.title).toBe('合成日程')
        options.success?.()
      },
    }
    await expect(addScheduleToPhoneCalendar(item(), platform)).resolves.toEqual({ kind: 'added' })
  })

  it('用户取消时返回 cancelled，不请求复制', async () => {
    let clipboardCalled = false
    const platform: CalendarPlatform = {
      addPhoneCalendar: (options) => options.fail?.({ errMsg: 'addPhoneCalendar:fail cancel' }),
      setClipboardData: () => {
        clipboardCalled = true
      },
    }
    await expect(addScheduleToPhoneCalendar(item(), platform)).resolves.toEqual({ kind: 'cancelled' })
    expect(clipboardCalled).toBe(false)
  })

  it('接口失败时降级为复制日程文本', async () => {
    let copied = ''
    const platform: CalendarPlatform = {
      addPhoneCalendar: (options) => options.fail?.({ errMsg: 'addPhoneCalendar:fail internal error' }),
      setClipboardData: (options) => {
        copied = options.data
        options.success?.()
      },
    }
    await expect(addScheduleToPhoneCalendar(item({ time: '09:30' }), platform)).resolves.toEqual({ kind: 'copied' })
    expect(copied).toContain('2026-12-20 09:30 合成日程')
  })

  it('缺少微信接口时直接复制', async () => {
    const platform: CalendarPlatform = {
      setClipboardData: (options) => options.success?.(),
    }
    await expect(addScheduleToPhoneCalendar(item(), platform)).resolves.toEqual({ kind: 'copied' })
  })

  it('复制也失败时返回 failed 并给出可读原因', async () => {
    const platform: CalendarPlatform = {
      setClipboardData: (options) => options.fail?.(),
    }
    const result = await addScheduleToPhoneCalendar(item(), platform)
    expect(result.kind).toBe('failed')
    expect(result.kind === 'failed' ? result.message : '').toContain('复制日程失败')
  })

  it('日期非法时不调用任何平台接口', async () => {
    let called = false
    const platform: CalendarPlatform = {
      addPhoneCalendar: () => {
        called = true
      },
    }
    const result = await addScheduleToPhoneCalendar(item({ date: '2026-02-30' }), platform)
    expect(result.kind).toBe('failed')
    expect(called).toBe(false)
  })
})
