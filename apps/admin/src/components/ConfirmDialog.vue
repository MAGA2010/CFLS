<script setup lang="ts">
import { computed } from 'vue'
import ModalShell from './ModalShell.vue'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const state = computed(() => ui.confirmState)
const open = computed(() => state.value !== null)
</script>

<template>
  <ModalShell
    :open="open"
    :title="state?.title ?? ''"
    :description="state?.description"
    :width="420"
    @close="ui.resolveConfirm(false)"
  >
    <template #footer>
      <button type="button" class="btn" @click="ui.resolveConfirm(false)">
        {{ state?.cancelText ?? '取消' }}
      </button>
      <button
        type="button"
        class="btn"
        :class="state?.danger ? 'btn-danger' : 'btn-primary'"
        @click="ui.resolveConfirm(true)"
      >
        {{ state?.confirmText ?? '确认' }}
      </button>
    </template>
  </ModalShell>
</template>
