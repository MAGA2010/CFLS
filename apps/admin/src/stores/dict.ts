import { defineStore } from 'pinia'
import type { ContentType } from '@/api/types'
import {
  categoriesFor,
  CONTENT_STATUSES,
  CONTENT_TYPES,
  STATUS_LABEL,
  typeCategoryLabel,
  type CategoryOption,
  type StatusTone,
  type TypeOption,
} from '@/lib/dict'

function categoriesOf(type: ContentType | '' | undefined): CategoryOption[] {
  return categoriesFor(type)
}

function labelOf(type: string, category: string): string {
  return typeCategoryLabel(type, category)
}

function statusLabelOf(status: string): string {
  return STATUS_LABEL[status] ?? status
}

/**
 * Static reference data from the contract (25 sections + student union).
 * Never cleared: it is code, not user data.
 */
export const useDictStore = defineStore('dict', () => {
  const types: TypeOption[] = CONTENT_TYPES
  const statuses: Array<{ value: string; label: string; tone: StatusTone }> = CONTENT_STATUSES

  return {
    types,
    statuses,
    categories: categoriesOf,
    label: labelOf,
    statusLabel: statusLabelOf,
  }
})
