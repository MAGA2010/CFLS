<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 18 })

const PATHS: Record<string, string[]> = {
  doc: ['M6 3.5h7l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1Z', 'M13 3.5V8h4.5', 'M8.5 12.5h7M8.5 16h4.5'],
  inbox: ['M3.5 12.5h4l1.5 2.5h6l1.5-2.5h4', 'M3.5 12.5 6 5h12l2.5 7.5v5a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1v-5Z'],
  shield: ['M12 3.5 19 6v6c0 4.2-2.9 7.3-7 8.5-4.1-1.2-7-4.3-7-8.5V6l7-2.5Z', 'm9 12 2.2 2.2L15.5 10'],
  logout: ['M15 8V5.5a1 1 0 0 0-1-1H5.5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1H14a1 1 0 0 0 1-1V16', 'M10.5 12h9', 'm16.5 8.5 3.5 3.5-3.5 3.5'],
  plus: ['M12 5.5v13M5.5 12h13'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z', 'm16.2 16.2 4 4'],
  back: ['m14 6-6 6 6 6'],
  copy: ['M9 9V5.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3.5', 'M4.5 9.5h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z'],
  refresh: ['M20 12a8 8 0 1 1-2.5-5.8', 'M20 4.5V10h-5.5'],
}

const paths = computed(() => PATHS[props.name] ?? [])
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path v-for="(d, index) in paths" :key="index" :d="d" />
  </svg>
</template>
