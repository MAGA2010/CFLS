import type { ContentDocument } from './contentBlocks';

/**
 * 校历/日程相关的纯函数。
 *
 * 说明：服务端日程契约尚未提供（等待 A 的契约 v3）。本模块只负责把
 * 已经按候选内容块协议发布出来的 `schedule` 块转换为月历视图需要的结构，
 * 不做任何网络请求，也不虚构日程数据。
 */

export type CalendarItem = {
  date: string;
  title: string;
  time?: string;
  location?: string;
  note?: string;
};

export type YearMonth = {
  year: number;
  /** 1 - 12 */
  month: number;
};

export const weekdayLabels = ['一', '二', '三', '四', '五', '六', '日'] as const;

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

/** 解析 `YYYY-MM-DD`，非法日期返回 null（不抛错，便于渲染层安全降级）。 */
export function parseDateKey(value: unknown): YearMonth & { day: number } | null {
  if (typeof value !== 'string') {
    return null;
  }
  const match = datePattern.exec(value.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  return { year, month, day };
}

export function daysInMonth(year: number, month: number): number {
  // Date.UTC 的 day=0 表示上个月最后一天，可避免手动维护闰年表。
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 以周一为第一列生成月历矩阵；非本月日期用 null 占位。 */
export function buildMonthGrid(year: number, month: number): Array<Array<number | null>> {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  // getUTCDay: 周日 0 … 周六 6；转换为周一为 0 的偏移。
  const offset = (firstWeekday + 6) % 7;
  const total = daysInMonth(year, month);
  const cells: Array<number | null> = [];
  for (let index = 0; index < offset; index += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= total; day += 1) {
    cells.push(day);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  const weeks: Array<Array<number | null>> = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }
  return weeks;
}

export function monthLabel(year: number, month: number): string {
  return `${year} 年 ${month} 月`;
}

export function shiftMonth(current: YearMonth, delta: number): YearMonth {
  const total = current.year * 12 + (current.month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

/** 今天（本地时区）的 YYYY-MM-DD，用于月历默认定位。 */
export function todayKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 从内容文档中按顺序取出所有日程条目；无日程时返回空数组。 */
export function extractScheduleItems(document: ContentDocument): CalendarItem[] {
  if (document.kind !== 'blocks') {
    return [];
  }
  const items: CalendarItem[] = [];
  for (const block of document.blocks) {
    if (block.type !== 'schedule') {
      continue;
    }
    for (const item of block.items) {
      items.push({
        date: item.date,
        title: item.title,
        time: item.time,
        location: item.location,
        note: item.note,
      });
    }
  }
  return items;
}

/** 只保留日期合法的条目，并按日期分组。 */
export function groupItemsByDate(items: CalendarItem[]): Map<string, CalendarItem[]> {
  const groups = new Map<string, CalendarItem[]>();
  for (const item of items) {
    if (!parseDateKey(item.date)) {
      continue;
    }
    const key = item.date.trim();
    const existing = groups.get(key);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
}

/** 月历视图使用的排序：日期升序，同一天按时间文本排序，缺时间排最后。 */
export function sortItems(items: CalendarItem[]): CalendarItem[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- tsconfig lib 不含 Array#toSorted，先用副本排序
  return [...items].sort((left, right) => {
    const dateOrder = left.date.localeCompare(right.date);
    if (dateOrder !== 0) {
      return dateOrder;
    }
    return (left.time ?? '99:99').localeCompare(right.time ?? '99:99');
  });
}

/**
 * 添加到手机日历失败或不可用时，降级为可复制的纯文本日程。
 * 不含任何个人信息，只包含已经公开发布的内容。
 */
export function formatItemCopy(item: CalendarItem): string {
  const lines = [`${item.date}${item.time ? ` ${item.time}` : ''} ${item.title}`];
  if (item.location) {
    lines.push(`地点：${item.location}`);
  }
  if (item.note) {
    lines.push(`备注：${item.note}`);
  }
  lines.push('（来源：校园指南小程序校历，测试环境合成数据）');
  return lines.join('\n');
}
