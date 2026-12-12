import type { ContentStatus, ContentType, InquiryKind, InquiryStatus, Role } from '@/api/types'

export interface CategoryOption {
  value: string
  label: string
  /** Column number in the school's 25-item list; 26 is the student union. */
  no: number
}

export interface TypeOption {
  value: ContentType
  label: string
  categories: CategoryOption[]
}

/**
 * Mirrors docs/系统架构与数据契约.md §8 (25 项栏目最小映射) plus the student
 * union. Keep in sync with TYPE_CATEGORY_PAIRS in apps/api/src/constants.ts —
 * the API rejects any pair that is missing there.
 */
export const CONTENT_TYPES: TypeOption[] = [
  {
    value: 'school',
    label: '学校概况',
    categories: [
      { value: 'overview', label: '学校概况', no: 1 },
      { value: 'head_message', label: '校长致辞', no: 2 },
      { value: 'mission', label: '使命愿景校训', no: 3 },
      { value: 'history', label: '发展历程', no: 4 },
      { value: 'faculty', label: '管理团队与师资', no: 5 },
      { value: 'partnerships', label: '认证与合作', no: 6 },
    ],
  },
  {
    value: 'academics',
    label: '课程体系',
    categories: [
      { value: 'overview', label: '课程体系总览', no: 7 },
      { value: 'foundation', label: '基础课程', no: 8 },
      { value: 'ap', label: 'AP 课程', no: 9 },
      { value: 'alevel', label: 'A-Level 课程', no: 10 },
      { value: 'subjects', label: '学科目录', no: 11 },
      { value: 'calendar', label: '校历', no: 12 },
    ],
  },
  {
    value: 'outcomes',
    label: '升学成果',
    categories: [
      { value: 'counseling', label: '升学指导体系', no: 13 },
      { value: 'outcomes', label: '升学去向与成就', no: 14 },
    ],
  },
  {
    value: 'admissions',
    label: '招生入学',
    categories: [
      { value: 'why_us', label: '为什么选择我们', no: 15 },
      { value: 'application', label: '申请流程', no: 16 },
      { value: 'requirements', label: '入学要求与测试', no: 17 },
      { value: 'fees', label: '学费与费用', no: 18 },
      { value: 'faq', label: '常见问题', no: 19 },
      { value: 'consultation', label: '咨询与预约', no: 20 },
    ],
  },
  {
    value: 'campus',
    label: '校园生活',
    categories: [
      { value: 'clubs', label: '社团、体育与艺术', no: 21 },
      { value: 'boarding', label: '寄宿、餐饮与健康', no: 22 },
      { value: 'facilities', label: '校园设施', no: 23 },
    ],
  },
  {
    value: 'news',
    label: '新闻动态',
    categories: [{ value: 'updates', label: '新闻、活动与通知', no: 24 }],
  },
  {
    value: 'contact',
    label: '联系我们',
    categories: [{ value: 'contact', label: '联系我们', no: 25 }],
  },
  {
    value: 'student_union',
    label: '学生会',
    categories: [{ value: 'overview', label: '学生会专区', no: 26 }],
  },
]

export const TYPE_LABEL: Record<string, string> = Object.fromEntries(
  CONTENT_TYPES.map((type) => [type.value, type.label]),
)

export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  CONTENT_TYPES.flatMap((type) => type.categories.map((category) => [`${type.value}:${category.value}`, category.label])),
)

export const CATEGORY_NO: Record<string, number> = Object.fromEntries(
  CONTENT_TYPES.flatMap((type) => type.categories.map((category) => [`${type.value}:${category.value}`, category.no])),
)

export function categoriesFor(type: ContentType | '' | undefined): CategoryOption[] {
  if (!type) return []
  return CONTENT_TYPES.find((item) => item.value === type)?.categories ?? []
}

export function typeCategoryLabel(type: string, category: string): string {
  const label = CATEGORY_LABEL[`${type}:${category}`]
  return label ? `${TYPE_LABEL[type] ?? type} · ${label}` : `${type} · ${category}`
}

export const CONTENT_STATUSES: Array<{ value: ContentStatus; label: string; tone: StatusTone }> = [
  { value: 'draft', label: '草稿', tone: 'neutral' },
  { value: 'pending_review', label: '待审核', tone: 'warn' },
  { value: 'approved', label: '已通过', tone: 'info' },
  { value: 'published', label: '已发布', tone: 'ok' },
]

export type StatusTone = 'neutral' | 'warn' | 'info' | 'ok'

export const STATUS_LABEL: Record<string, string> = Object.fromEntries(
  CONTENT_STATUSES.map((status) => [status.value, status.label]),
)

export const STATUS_TONE: Record<string, StatusTone> = Object.fromEntries(
  CONTENT_STATUSES.map((status) => [status.value, status.tone]),
)

export const ROLE_LABEL: Record<Role, string> = {
  editor: '编辑',
  reviewer: '审核',
  admissions: '招办',
  admin: '管理员',
}

export const ROLE_ORDER: Role[] = ['admin', 'reviewer', 'editor', 'admissions']

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  'auth.login.success': '登录成功',
  'auth.login.failure': '登录失败',
  'auth.logout': '退出登录',
  'authz.denied': '权限拒绝',
  'content.create': '新建内容',
  'content.update': '修改内容',
  'content.submit': '送审',
  'content.approve': '审核通过',
  'content.reject': '驳回',
  'content.publish': '发布',
  'content.unpublish': '下架',
  'inquiry.read': '查看咨询',
}

export const AUDIT_RESULT_LABEL: Record<string, string> = {
  success: '成功',
  failure: '失败',
  denied: '拒绝',
}

export const INQUIRY_KIND_LABEL: Record<InquiryKind, string> = {
  consultation: '咨询',
  visit: '参观',
}

export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = {
  new: '未查看',
  viewed: '已查看',
}

export const ENVIRONMENT_LABEL: Record<string, string> = {
  local: '本地环境',
  staging: '测试环境',
  production: '生产环境',
}
