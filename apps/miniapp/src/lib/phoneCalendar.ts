import { formatItemCopy, parseDateKey, type CalendarItem } from './calendar';

/**
 * 添加到手机日历。
 *
 * 微信端优先调用 `wx.addPhoneCalendar`（基础库 2.15.0+）；当接口不可用、
 * 用户取消或调用失败时，降级为复制日程文本，保证用户仍可手动添加。
 * 不写 storage、不采集任何个人信息。
 */

export type AddCalendarResult =
  | { kind: 'added' }
  | { kind: 'cancelled' }
  | { kind: 'copied' }
  | { kind: 'failed'; message: string };

type PhoneCalendarOptions = {
  startTime: number;
  endTime: number;
  allDay: boolean;
  title: string;
  location?: string;
  description?: string;
  success?: () => void;
  fail?: (error: { errMsg?: string }) => void;
  complete?: () => void;
};

export type CalendarPlatform = {
  addPhoneCalendar?: (options: PhoneCalendarOptions) => void;
  setClipboardData?: (options: { data: string; success?: () => void; fail?: () => void }) => void;
};

function defaultPlatform(): CalendarPlatform {
  const platform: CalendarPlatform = {};
  try {
    // 只在微信小程序运行时存在；H5/开发环境会走复制降级。
    // oxlint-disable-next-line no-unsafe-member-access
    const scope = (globalThis as Record<string, unknown>).wx as
      | { addPhoneCalendar?: CalendarPlatform['addPhoneCalendar'] }
      | undefined;
    if (typeof scope?.addPhoneCalendar === 'function') {
      platform.addPhoneCalendar = scope.addPhoneCalendar.bind(scope);
    }
  } catch {
    // 读取全局对象失败时保持降级路径。
  }
  try {
    // oxlint-disable-next-line no-unsafe-member-access
    const scope = (globalThis as Record<string, unknown>).uni as
      | { setClipboardData?: CalendarPlatform['setClipboardData'] }
      | undefined;
    if (typeof scope?.setClipboardData === 'function') {
      platform.setClipboardData = scope.setClipboardData.bind(scope);
    }
  } catch {
    // 同上。
  }
  return platform;
}

/** 把 `YYYY-MM-DD` + 可选 `HH:mm` 转为秒级时间戳；日期非法返回 null。 */
export function toStartTimestamp(item: CalendarItem): number | null {
  const date = parseDateKey(item.date);
  if (!date) {
    return null;
  }
  let hour = 0;
  let minute = 0;
  if (item.time) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(item.time.trim());
    if (match) {
      hour = Number(match[1]);
      minute = Number(match[2]);
      if (hour > 23 || minute > 59) {
        return null;
      }
    }
  }
  // 使用本地时区构造，避免日历 App 展示成 UTC 时间。
  return Math.floor(new Date(date.year, date.month - 1, date.day, hour, minute, 0, 0).getTime() / 1000);
}

function copyFallback(item: CalendarItem, platform: CalendarPlatform): Promise<AddCalendarResult> {
  return new Promise((resolve) => {
    if (typeof platform.setClipboardData !== 'function') {
      resolve({ kind: 'failed', message: '当前环境不支持添加到手机日历，也无法复制日程文本。' });
      return;
    }
    platform.setClipboardData({
      data: formatItemCopy(item),
      success: () => resolve({ kind: 'copied' }),
      fail: () => resolve({ kind: 'failed', message: '复制日程失败，请稍后重试。' }),
    });
  });
}

export function addScheduleToPhoneCalendar(
  item: CalendarItem,
  platform: CalendarPlatform = defaultPlatform(),
): Promise<AddCalendarResult> {
  const startTime = toStartTimestamp(item);
  if (startTime === null) {
    return Promise.resolve({ kind: 'failed', message: '日程日期不完整，暂不能添加到手机日历。' });
  }
  if (typeof platform.addPhoneCalendar !== 'function') {
    return copyFallback(item, platform);
  }
  return new Promise((resolve) => {
    let settled = false;
    const settle = (result: AddCalendarResult) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };
    try {
      platform.addPhoneCalendar?.({
        startTime,
        endTime: startTime + 60 * 60,
        allDay: !item.time,
        title: item.title,
        location: item.location,
        description: item.note,
        success: () => settle({ kind: 'added' }),
        fail: (error) => {
          const message = error.errMsg ?? '';
          if (/cancel/i.test(message)) {
            settle({ kind: 'cancelled' });
            return;
          }
          void copyFallback(item, platform).then(settle);
        },
      });
    } catch {
      void copyFallback(item, platform).then(settle);
    }
  });
}
