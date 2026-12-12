<script setup lang="ts">
import type { HeadingBlock } from '../../lib/contentBlocks'

defineProps<{ block: HeadingBlock }>()
</script>

<template>
  <text class="block-heading" :class="'block-heading-' + block.level" user-select>{{ block.text }}</text>
</template>

<style scoped lang="scss">
.block-heading {
  min-width: 0;
  color: $text-primary;
  font-weight: 750;
  line-height: 1.4;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.block-heading-2 { font-size: calc(#{$font-title} * var(--cfls-font-scale, 1)); }
.block-heading-3 { font-size: calc(#{$font-body} * var(--cfls-font-scale, 1)); font-weight: 700; }
</style>
