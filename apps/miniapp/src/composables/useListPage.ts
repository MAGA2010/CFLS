import { computed, reactive, shallowRef } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { publicApi } from '../api'
import { notFound } from '../api/client'
import { categoryLabel, catalogCategoryOptions } from '../lib/categories'
import { catalogGroups, getListContext } from '../lib/routes'
import { useContentList } from './useContentList'

/**
 * 列表页状态。
 *
 * 分类筛选只使用 25 项栏目映射中已登记的 category（见 docs/栏目映射.md），
 * 不会凭空发明服务端不存在的分类参数。服务端暂未提供的年级/学科检索在
 * 独立搜索页做客户端匹配，并明确标注限制。
 */
export function useListPage(news = false) {
  const context = shallowRef(news ? getListContext({ type: 'news' }) : undefined)
  const title = computed(() => news ? '新闻' : context.value?.title ?? '栏目内容')
  const categories = computed(() => (context.value ? catalogCategoryOptions(context.value.type) : []))
  const activeCategory = computed(() => context.value?.category)
  const list = reactive(useContentList((page) => {
    if (!context.value) return Promise.reject(notFound())
    const { type, category } = context.value
    return publicApi.list({ type, category, page, pageSize: 20 })
  }))

  function setCategory(category?: string) {
    const current = context.value
    if (!current) return
    if (current.category === category) return
    const group = catalogGroups.find(({ type }) => type === current.type)
    const nextTitle = category
      ? group?.entries.find((entry) => entry.category === category)?.title ?? categoryLabel(category)
      : group?.title ?? current.title
    context.value = category
      ? { type: current.type, category, title: nextTitle }
      : { type: current.type, title: nextTitle }
    void list.refresh()
  }

  onLoad((options) => {
    if (!news) context.value = getListContext(options)
    void list.refresh()
  })
  onPullDownRefresh(async () => {
    try { await list.refresh() } finally { uni.stopPullDownRefresh() }
  })
  onReachBottom(() => {
    if (!list.paginationError) void list.loadMore()
  })

  return { title, context, categories, activeCategory, list, setCategory }
}
