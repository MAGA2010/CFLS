import type { ContentFilter } from './routes'

/**
 * 首页配置（可单测）：
 * - 固定 7 个数据区块，每块一个请求，互不阻塞；首页首屏请求数 = 7（BX-601 目标 ≤7）。
 * - 通知条复用“最新新闻”的同一份结果，宫格入口为静态配置，都不额外发请求。
 * - 活动列表接口尚未提供（等待上游契约），因此活动区块只展示真实状态说明，
 *   不发请求、不伪造演示数据。
 */
export type HomeSectionConfig = {
  key: string
  title: string
  link: string
  filter: ContentFilter
  size: number
}

export const homeSections: readonly HomeSectionConfig[] = [
  { key: 'news', title: '最新新闻', link: '全部新闻', filter: { type: 'news' }, size: 3 },
  { key: 'school', title: '学校介绍', link: '了解学校', filter: { type: 'school', category: 'overview' }, size: 1 },
  { key: 'academics', title: '课程体系', link: '浏览课程', filter: { type: 'academics' }, size: 1 },
  { key: 'outcomes', title: '升学指导', link: '查看升学', filter: { type: 'outcomes' }, size: 1 },
  { key: 'campus', title: '校园生活', link: '探索校园', filter: { type: 'campus' }, size: 1 },
  { key: 'student_union', title: '学生会', link: '学生会专区', filter: { type: 'student_union' }, size: 1 },
  { key: 'admissions', title: '招生信息', link: '查看招生', filter: { type: 'admissions' }, size: 1 },
]

export const homeRequestCount = homeSections.length

export type HomeGridEntry = { label: string; filter: ContentFilter }

export const homeGridEntries: readonly HomeGridEntry[] = [
  { label: '学校介绍', filter: { type: 'school' } },
  { label: '课程体系', filter: { type: 'academics' } },
  { label: '升学指导', filter: { type: 'outcomes' } },
  { label: '招生信息', filter: { type: 'admissions' } },
  { label: '校园生活', filter: { type: 'campus' } },
  { label: '学生会', filter: { type: 'student_union' } },
  { label: '校园新闻', filter: { type: 'news' } },
  { label: '联系我们', filter: { type: 'contact' } },
]

export const upcomingActivitiesTitle = '即将开始的活动'
export const upcomingActivitiesBlockedNote = '活动列表与报名接口尚未接入（等待上游契约更新），此处不展示演示活动数据。'
