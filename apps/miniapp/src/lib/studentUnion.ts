import type { ContentFilter } from './routes'

/**
 * 学生会专区四个分段。
 *
 * - `overview`：已在 25 项栏目映射中登记（student_union / overview）。
 * - `updates`、`notices`、`recruitment`：B 端向上游提出的 category 候选，
 *   目前契约与种子数据都未正式登记。页面按真实接口请求，服务端没有对应内容时
 *   显示独立空态，绝不伪造数据；待 A 确认 category 约定后再补齐映射文档。
 */
export type StudentUnionSegmentKey = 'intro' | 'updates' | 'notices' | 'recruitment'

export type StudentUnionSegment = {
  key: StudentUnionSegmentKey
  title: string
  category: string
  empty: 'no-content' | 'pending-school'
  note?: string
}

export const studentUnionSegments: readonly StudentUnionSegment[] = [
  { key: 'intro', title: '简介', category: 'overview', empty: 'pending-school' },
  { key: 'updates', title: '动态', category: 'updates', empty: 'no-content' },
  { key: 'notices', title: '通知', category: 'notices', empty: 'no-content' },
  {
    key: 'recruitment',
    title: '招新',
    category: 'recruitment',
    empty: 'no-content',
    note: '招新报名测试流程待活动报名接口接入后开放，本页仅展示已发布内容，不采集报名信息。',
  },
]

export function segmentByKey(key: StudentUnionSegmentKey): StudentUnionSegment | undefined {
  return studentUnionSegments.find((segment) => segment.key === key)
}

export function segmentFilter(segment: StudentUnionSegment): ContentFilter {
  return { type: 'student_union', category: segment.category }
}
