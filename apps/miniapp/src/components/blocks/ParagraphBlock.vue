<script setup lang="ts">
import type { ParagraphBlock } from '../../lib/contentBlocks'

defineProps<{ block: ParagraphBlock }>()
</script>

<template>
  <text class="block-paragraph" user-select>{{ block.text }}</text>
</template>

<style scoped lang="scss">
.block-paragraph {
  min-width: 0;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
  word-break: break-word;
  white-space: pre-wrap;
}
</style>
