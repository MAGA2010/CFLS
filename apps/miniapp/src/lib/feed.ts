import type { ContentType } from '../api/public'
import { catalogGroups } from './routes'

/**
 * 家长端首页 = 单列图文流（公众号式），不是 8 宫格门户。
 *
 * 为什么改：原来的首页把内容按 7 个栏目切开，每块单独请求，家长进门先看到
 * 目录，想看“全部新闻”还得知道新闻藏在哪个栏目里。现在的首页只有一条流：
 * 全部已发布内容按发布时间倒序，首屏 1 次请求，滚动再取下一页。
 *
 * 栏目没有删掉，只是从“进门第一屏”降级成“按栏目浏览”的二级入口。
 */
export const feedPageSize = 20

/** 首屏请求数：从 7 降到 1（BX-601 的预算上限是 7，这里只用了 1）。 */
export const homeRequestBudget = 1

/** 顶部栏目名与账号名，公众号式首页和分享回退都使用同一口径。 */
export const feedNavTitle = '学校发布'
export const feedTitle = '成都外国语学校国际部'

/** 首页顶部说明，告诉家长这一屏是什么、按什么排序。 */
export const feedIntro = '学校发布的全部内容，按发布时间排列'

const typeLabels = new Map<string, string>(catalogGroups.map(({ type, title }) => [type, title]))

/** 栏目中文名，用于图文流里的分类标签。 */
export function typeLabel(type: ContentType | string): string {
  return typeLabels.get(type) ?? '校园内容'
}
