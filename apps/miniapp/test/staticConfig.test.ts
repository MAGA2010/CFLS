import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contentTypes } from '../src/api/generated'
import { categoryLabel, catalogCategoryOptions } from '../src/lib/categories'
import {
  contactChannelDefinitions, contactChannels, unconfirmedChannels,
} from '../src/lib/contact'
import {
  homeGridEntries, homeRequestCount, homeSections, upcomingActivitiesBlockedNote,
} from '../src/lib/home'
import { catalogGroups, route } from '../src/lib/routes'
import { segmentByKey, segmentFilter, studentUnionSegments } from '../src/lib/studentUnion'

const here = dirname(fileURLToPath(import.meta.url))

/** pages.json 支持条件编译注释，读取前先去掉整行注释。 */
function readPagesConfig(): { pages: Array<{ path: string }>; tabBar: { list: Array<{ pagePath: string }> } } {
  const source = readFileSync(join(here, '../src/pages.json'), 'utf8')
  return JSON.parse(source.replace(/^\s*\/\/.*$/gm, ''))
}

describe('首页配置（BX-601 请求数预算）', () => {
  it('固定 7 个数据区块且区块类型唯一，满足首屏 ≤7 次请求目标', () => {
    expect(homeSections).toHaveLength(7)
    expect(homeRequestCount).toBe(7)
    expect(new Set(homeSections.map(({ filter }) => filter.type)).size).toBe(7)
    expect(new Set(homeSections.map(({ key }) => key)).size).toBe(7)
  })

  it('每个区块使用契约内的内容类型，列表条数不超过 3', () => {
    const allowed = new Set<string>(contentTypes)
    for (const section of homeSections) {
      expect(allowed.has(section.filter.type)).toBe(true)
      expect(section.size).toBeGreaterThanOrEqual(1)
      expect(section.size).toBeLessThanOrEqual(3)
      expect(section.title.length).toBeGreaterThan(0)
      expect(section.link.length).toBeGreaterThan(0)
    }
  })

  it('宫格入口只使用契约内容类型，且活动区块明确标注接口未接入', () => {
    const allowed = new Set<string>(contentTypes)
    expect(homeGridEntries).toHaveLength(8)
    for (const entry of homeGridEntries) {
      expect(allowed.has(entry.filter.type)).toBe(true)
    }
    expect(upcomingActivitiesBlockedNote).toContain('尚未接入')
  })
})

describe('分类筛选（只使用 25 项栏目映射已登记的 category）', () => {
  it('每个栏目分类都有中文标签，未知分类回退为原始值', () => {
    const categories = new Set(catalogGroups.flatMap((group) => group.entries.map(({ category }) => category)))
    for (const category of categories) {
      expect(categoryLabel(category)).not.toBe(category)
      expect(categoryLabel(category).length).toBeGreaterThan(0)
    }
    expect(categoryLabel('unknown_category')).toBe('unknown_category')
  })

  it('多条目栏目生成“全部 + 分类”筛选，单条目栏目不生成筛选', () => {
    expect(catalogCategoryOptions('school')).toHaveLength(7)
    expect(catalogCategoryOptions('school')[0]).toEqual({ label: '全部' })
    expect(catalogCategoryOptions('academics').map(({ label }) => label)).toContain('AP 课程')
    expect(catalogCategoryOptions('news')).toEqual([])
    expect(catalogCategoryOptions('contact')).toEqual([])
  })

  it('筛选提供的 category 全部来自栏目映射，不发明服务端分类', () => {
    const registered = new Set(catalogGroups.flatMap((group) => group.entries.map(({ category }) => category)))
    for (const type of ['school', 'academics', 'outcomes', 'admissions', 'campus'] as const) {
      for (const option of catalogCategoryOptions(type)) {
        if (option.category) expect(registered.has(option.category)).toBe(true)
      }
    }
  })
})

describe('学生会专区（WP-08）', () => {
  it('四个分段各自有独立 category 与空态类型', () => {
    expect(studentUnionSegments.map(({ key }) => key)).toEqual(['intro', 'updates', 'notices', 'recruitment'])
    expect(new Set(studentUnionSegments.map(({ category }) => category)).size).toBe(4)
    expect(studentUnionSegments[0]).toMatchObject({ category: 'overview', empty: 'pending-school' })
    for (const segment of studentUnionSegments.slice(1)) {
      expect(segment.empty).toBe('no-content')
    }
  })

  it('简介分段复用契约已登记的 student_union/overview 映射', () => {
    const registered = catalogGroups
      .find(({ type }) => type === 'student_union')
      ?.entries.some(({ category }) => category === 'overview')
    expect(registered).toBe(true)
    const intro = segmentByKey('intro')
    expect(intro && segmentFilter(intro)).toEqual({ type: 'student_union', category: 'overview' })
  })

  it('动态/通知/招新是待上游确认的候选 category，页面按真实接口请求', () => {
    for (const key of ['updates', 'notices', 'recruitment'] as const) {
      const segment = segmentByKey(key)
      expect(segment && segmentFilter(segment)).toMatchObject({ type: 'student_union' })
    }
    expect(segmentByKey('recruitment')?.note).toContain('不采集报名信息')
  })
})

describe('联系我们（WP-07）', () => {
  it('没有经确认的地址/电话/坐坐标数据时，所有渠道都不可点击', () => {
    const channels = contactChannels()
    expect(channels).toHaveLength(contactChannelDefinitions.length)
    expect(channels.every(({ confirmed }) => confirmed === false)).toBe(true)
    expect(unconfirmedChannels(channels)).toHaveLength(channels.length)
    for (const channel of channels) expect(channel.value).toBeUndefined()
  })

  it('渠道定义覆盖地址、电话、地图、社交账号与邮箱', () => {
    expect(contactChannelDefinitions.map(({ kind }) => kind)).toEqual([
      'address', 'phone', 'map', 'social', 'email',
    ])
  })
})

describe('路由注册与页面声明一致（BX-602）', () => {
  it('routes.ts 中声明的页面都已在 pages.json 注册', () => {
    const declared = new Set(readPagesConfig().pages.map(({ path }) => path.replace(/^\//, '')))
    const uniqueRoutes = new Set(Object.values(route))
    for (const path of uniqueRoutes) {
      expect(declared.has(path.replace(/^\//, '')), `missing page registration: ${path}`).toBe(true)
    }
  })

  it('搜索页、学生会页与联系我们页已注册；标签页只包含三个主页面', () => {
    const config = readPagesConfig()
    const declared = new Set(config.pages.map(({ path }) => path))
    expect(declared.has('pages/search/index')).toBe(true)
    expect(declared.has('pages/student-union/index')).toBe(true)
    expect(declared.has('pages/contact/index')).toBe(true)
    expect(config.tabBar.list.map(({ pagePath }) => pagePath)).toEqual([
      'pages/home/index', 'pages/catalog/index', 'pages/news/list',
    ])
  })
})
