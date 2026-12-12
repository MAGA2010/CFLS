import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastTone = 'info' | 'success' | 'error'

export interface Toast {
  id: number
  message: string
  tone: ToastTone
}

export interface ConfirmOptions {
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

interface ConfirmState extends ConfirmOptions {
  open: true
}

let nextId = 1

export const useUiStore = defineStore('ui', () => {
  const toasts = ref<Toast[]>([])
  const confirmState = ref<ConfirmState | null>(null)
  let resolver: ((value: boolean) => void) | null = null

  function toast(message: string, tone: ToastTone = 'info'): void {
    const id = nextId++
    toasts.value = [...toasts.value, { id, message, tone }]
    setTimeout(() => dismiss(id), tone === 'error' ? 6000 : 4000)
  }

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter((item) => item.id !== id)
  }

  /** Promise-based confirm so callers can `await` inside a router guard. */
  function askConfirm(options: ConfirmOptions): Promise<boolean> {
    if (resolver) {
      resolver(false)
      resolver = null
    }
    confirmState.value = { open: true, ...options }
    return new Promise<boolean>((resolve) => {
      resolver = resolve
    })
  }

  function resolveConfirm(value: boolean): void {
    const pending = resolver
    resolver = null
    confirmState.value = null
    pending?.(value)
  }

  return { toasts, confirmState, toast, dismiss, askConfirm, resolveConfirm }
})
