import { computed, ref, shallowRef } from 'vue'
import { asClientError, type ClientError } from '../api/client'
import type { ContentSummary } from '../api/public'
import {
  collectSearchResults,
  isSearchableKeyword,
  normalizeKeyword,
  searchScopeHint,
  type SearchOutcome,
  type SearchRead,
  type SearchTypeFilter,
} from '../lib/search'

export type SearchPhase = 'idle' | 'searching' | 'ready' | 'error'

/**
 * 搜索状态机：generation 保证旧请求不会覆盖新查询；
 * 结果只来自公开接口的已发布内容，从不读取本地缓存。
 */
export function useSearch(read: SearchRead) {
  const keyword = ref('')
  const filter = ref<SearchTypeFilter>('all')
  const phase = ref<SearchPhase>('idle')
  const items = shallowRef<ContentSummary[]>([])
  const error = shallowRef<ClientError>()
  const scanned = ref(0)
  const truncated = ref(false)
  const partial = ref(false)
  const searched = computed(() => phase.value === 'ready' || (phase.value === 'error' && items.value.length > 0))
  const hint = computed(() => searchScopeHint(filter.value))
  let generation = 0

  function reset() {
    generation += 1
    phase.value = 'idle'
    items.value = []
    error.value = undefined
    scanned.value = 0
    truncated.value = false
    partial.value = false
  }

  function apply(outcome: SearchOutcome) {
    items.value = outcome.items
    scanned.value = outcome.scanned
    truncated.value = outcome.truncated
    partial.value = outcome.partial
    phase.value = 'ready'
  }

  async function run(rawKeyword: string = keyword.value) {
    const normalized = normalizeKeyword(rawKeyword)
    keyword.value = normalized
    if (!isSearchableKeyword(normalized)) {
      reset()
      return
    }
    const version = ++generation
    phase.value = 'searching'
    items.value = []
    error.value = undefined
    scanned.value = 0
    truncated.value = false
    partial.value = false
    try {
      const outcome = await collectSearchResults(read, filter.value, normalized)
      if (version === generation) apply(outcome)
    } catch (cause) {
      if (version !== generation) return
      error.value = asClientError(cause)
      phase.value = 'error'
    }
  }

  function setFilter(next: SearchTypeFilter) {
    if (next === filter.value) return
    filter.value = next
    if (isSearchableKeyword(keyword.value)) void run()
  }

  function clear() {
    keyword.value = ''
    reset()
  }

  return {
    keyword, filter, phase, items, error, scanned, truncated, partial, searched, hint,
    run, setFilter, clear, retry: () => run(),
  }
}
