/**
 * “联系我们”页面的可操作渠道。
 *
 * 当前公开内容契约（v2）只有 title/summary/body 文本字段，没有结构化的地址、电话、
 * 坐标或社交账号字段。按 B 任务书要求：没有经确认的数据时不得渲染可点击的拨号或
 * 导航按钮，也不得从正文自由文本里猜电话号码或地址。因此本模块只在契约补齐后
 * 返回已确认渠道；在那之前所有渠道都是“待学校确认”的禁用展示态。
 */
export type ContactChannelKind = 'address' | 'phone' | 'map' | 'social' | 'email'

export type ContactChannel = {
  kind: ContactChannelKind
  label: string
  /** 只有 confirmed 为 true 时页面才允许渲染可点击操作。 */
  confirmed: boolean
  value?: string
}

export type ContactChannelDefinition = {
  kind: ContactChannelKind
  label: string
  action: 'dial' | 'navigate' | 'copy' | 'none'
}

export const contactChannelDefinitions: readonly ContactChannelDefinition[] = [
  { kind: 'address', label: '学校地址', action: 'navigate' },
  { kind: 'phone', label: '咨询电话', action: 'dial' },
  { kind: 'map', label: '地图位置', action: 'navigate' },
  { kind: 'social', label: '公众号 / 社交账号', action: 'copy' },
  { kind: 'email', label: '联系邮箱', action: 'copy' },
]

export const contactPendingNote = '地址、电话、地图与社交账号仅在收到学校确认后展示。当前未取得确认信息，因此不提供可点击的拨号或导航入口。'
export const wechatServiceNote = '微信客服需要在小程序后台完成配置后开放，当前未接入。'
export const contactTestNotice = '本页为测试环境页面，仅展示已发布的合成数据。'

/** 契约补齐结构化字段前，任何渠道都不能标记为已确认。 */
export function contactChannels(): ContactChannel[] {
  return contactChannelDefinitions.map((definition) => ({
    kind: definition.kind,
    label: definition.label,
    confirmed: false,
  }))
}

export function unconfirmedChannels(channels: ReadonlyArray<ContactChannel>): ContactChannel[] {
  return channels.filter((channel) => !channel.confirmed)
}
