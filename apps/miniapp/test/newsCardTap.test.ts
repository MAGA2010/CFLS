import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { detailUrl } from '../src/lib/routes'

const here = dirname(fileURLToPath(import.meta.url))

function source(relativePath: string): string {
  return readFileSync(join(here, '..', relativePath), 'utf8')
}

/**
 * 回归来源（Issue #2，2026-12-14 复验意见）：H5 端点击新闻卡片时，
 * uni-app 会把自定义组件上的 @tap 同时编译为原生 click 监听，父组件收到的是
 * MouseEvent 而不是 emit 的文章 ID，导航到 id=%5Bobject%20Object%5D 的错误详情。
 * 修复后 ArticleCard 只负责展示，由调用方用循环变量 article.id 显式导航。
 */
describe('文章卡片点击链路（新闻页/首页/学生会/搜索）', () => {
  it('ArticleCard 不再自行绑定 tap 或发起导航事件，保持纯展示', () => {
    const card = source('src/components/ArticleCard.vue')
    expect(card).not.toContain('defineEmits')
    expect(card).not.toContain('@tap')
    expect(card).not.toContain("emit('tap'")
  })

  it('四处调用方都在包裹层用循环变量 article.id 导航，不把点击事件对象传给路由', () => {
    const bindings = [
      ['src/components/ContentListBody.vue', 'openDetail(article.id, news)'],
      ['src/components/HomeSection.vue', "emit('article', article.id)"],
      ['src/pages/student-union/index.vue', 'openArticle(article.id)'],
      ['src/pages/search/index.vue', 'open(article.id)'],
    ] as const
    for (const [file, expected] of bindings) {
      const text = source(file)
      expect(text, `${file} 应显式传入 article.id`).toContain(expected)
      const usages = text.match(/<ArticleCard[\s\S]*?\/>/g) ?? []
      expect(usages.length, `${file} 应至少渲染一处 ArticleCard`).toBeGreaterThan(0)
      for (const usage of usages) {
        expect(usage, `${file} 不应再在 ArticleCard 上绑定 @tap`).not.toContain('@tap')
      }
    }
  })

  it('详情路由把文章 ID 原样编码进 URL，标题等对象不会进入 URL', () => {
    const id = '984c5c0e-ed4d-44cb-a79d-12eee5837656'
    expect(detailUrl(id, true)).toBe(`/pages/news/detail?id=${id}`)
    expect(detailUrl(id)).toBe(`/pages/content/detail?id=${id}`)
    expect(detailUrl(id)).not.toContain('object')
  })
})
