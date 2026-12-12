<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    description?: string
    placement?: 'center' | 'end'
    width?: number
    closeOnEsc?: boolean
    closeOnOverlay?: boolean
  }>(),
  { description: '', width: 460, closeOnEsc: true, closeOnOverlay: true },
)

const emit = defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
let previousFocus: HTMLElement | null = null

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusableItems(): HTMLElement[] {
  if (!panel.value) return []
  return Array.from(panel.value.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (item) => item.offsetParent !== null || item === document.activeElement,
  )
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.open) return
  if (event.key === 'Escape' && props.closeOnEsc) {
    event.stopPropagation()
    emit('close')
    return
  }
  if (event.key !== 'Tab') return
  const items = focusableItems()
  if (items.length === 0) {
    event.preventDefault()
    return
  }
  const first = items[0]
  const last = items[items.length - 1]
  if (!first || !last) return
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      previousFocus = document.activeElement as HTMLElement | null
      document.body.style.overflow = 'hidden'
      document.addEventListener('keydown', onKeydown, true)
      await nextTick()
      const items = focusableItems()
      ;(items[0] ?? panel.value)?.focus()
    } else {
      document.removeEventListener('keydown', onKeydown, true)
      document.body.style.overflow = ''
      previousFocus?.focus?.()
      previousFocus = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown, true)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" :class="{ 'overlay-end': placement === 'end' }" @mousedown.self="closeOnOverlay && emit('close')">
      <div
        ref="panel"
        class="panel"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        :style="{ width: `${width}px` }"
        tabindex="-1"
      >
        <header class="panel-head">
          <h2 class="panel-title">{{ title }}</h2>
          <p v-if="description" class="panel-desc">{{ description }}</p>
        </header>
        <div v-if="$slots.default" class="panel-body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="panel-foot">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(16, 24, 40, 0.45);
  backdrop-filter: blur(1px);
}

.panel {
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  animation: rise 0.14s ease-out;
}

.overlay-end {
  justify-content: flex-end;
  padding: 0;
}

.overlay-end .panel {
  height: 100%;
  max-height: 100%;
  max-width: 92vw;
  border-radius: 0;
  animation-name: slide-in;
}

.overlay-end .panel-body {
  flex: 1;
}

@keyframes slide-in {
  from { transform: translateX(12px); opacity: 0.6; }
  to { transform: none; opacity: 1; }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.99);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.panel-head {
  padding: 20px 22px 0;
}

.panel-title {
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.panel-desc {
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-muted);
  line-height: 1.6;
}

.panel-body {
  padding: 16px 22px;
  overflow-y: auto;
}

.panel-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 0 22px 20px;
}
</style>
