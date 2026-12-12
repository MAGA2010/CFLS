import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

function positiveInteger(value: unknown, fallback: number): number {
  const n = typeof value === 'string' ? Number(value) : NaN
  return Number.isSafeInteger(n) && n > 0 ? n : fallback
}

export function useRoutePagination() {
  const route = useRoute()
  const router = useRouter()
  const page = computed(() => positiveInteger(route.query.page, 1))
  const pageSize = computed(() => {
    const size = positiveInteger(route.query.pageSize, 20)
    return size <= 100 ? size : 20
  })

  function changePage(next: number): void {
    void router.replace({ query: { ...route.query, page: String(next) } })
  }

  function changePageSize(size: number): void {
    void router.replace({ query: { ...route.query, page: undefined, pageSize: String(size) } })
  }

  return { page, pageSize, changePage, changePageSize }
}
