import type { ContentType } from '../api/public'
import { catalogGroups } from './routes'

/** 已知 category 的中文名；未知 category 原样展示，不臆造栏目。 */
export const categoryLabels: Record<string, string> = {
  overview: '总览',
  head_message: '校长致辞',
  mission: '使命愿景',
  history: '发展历程',
  faculty: '师资团队',
  partnerships: '认证合作',
  foundation: '基础课程',
  ap: 'AP 课程',
  alevel: 'A-Level 课程',
  subjects: '学科目录',
  calendar: '校历',
  counseling: '升学指导',
  outcomes: '升学去向',
  why_us: '为什么选择',
  application: '申请流程',
  requirements: '入学要求',
  fees: '学费费用',
  faq: '常见问题',
  consultation: '咨询预约',
  clubs: '社团艺术',
  boarding: '寄宿健康',
  facilities: '校园设施',
  updates: '动态',
  notices: '通知',
  recruitment: '招新',
  events: '活动',
  contact: '联系我们',
}

export function categoryLabel(category: string): string {
  return categoryLabels[category] ?? category
}

export type CategoryOption = { category?: string; label: string }

/** 栏目映射文档中登记的 category 才作为筛选项，避免向服务端发送猜测的分类。 */
export function catalogCategoryOptions(type: ContentType): CategoryOption[] {
  const section = catalogGroups.find((group) => group.type === type)
  const entries = section?.entries ?? []
  if (entries.length < 2) return []
  return [
    { label: '全部' },
    ...entries.map((entry) => ({ category: entry.category, label: entry.title })),
  ]
}
