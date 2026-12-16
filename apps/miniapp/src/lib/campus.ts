import type { ContentSummary } from '../api/public'

export const views = [
  { key: 'gate', title: '立学中华，语通世界', alt: '成都外国语学校正门' },
  { key: 'square', title: '校园里的世界地图', alt: '校园广场上的世界地图' },
  { key: 'pavilion', title: '水榭一角', alt: '校园池畔的凉亭与假山' },
] as const

// Campus views illustrate demo content only. Never imply these are photos of actual news events.
const pictures: Record<string, string> = {
  overview: 'building', head_message: 'pavilion', mission: 'motto', history: 'garden',
  faculty: 'arch', partnerships: 'square', foundation: 'motto', ap: 'square',
  alevel: 'arch', subjects: 'building', calendar: 'pavilion', counseling: 'garden',
  outcomes: 'square', why_us: 'gate', application: 'arch', requirements: 'building',
  fees: 'garden', faq: 'motto', consultation: 'gate', clubs: 'square', boarding: 'pavilion',
  facilities: 'arch', updates: 'garden', contact: 'gate',
}

export function campusPhoto(item: ContentSummary) {
  if (!item.isDemo) return ''
  const key = item.category === 'overview' && item.type !== 'school' ? 'gate' : pictures[item.category]
  return key ? '/static/campus/' + key + '.jpg' : ''
}

export function articleTitle(item: ContentSummary) {
  return item.isDemo ? item.title.replace(/^合成(?:新闻)?[：:]/, '') || item.title : item.title
}
