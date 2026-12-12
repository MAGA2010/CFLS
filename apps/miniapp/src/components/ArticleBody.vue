<script setup lang="ts">
import { computed } from 'vue'
import ContentBlocks from './blocks/ContentBlocks.vue'
import { parseContentDocument } from '../lib/contentBlocks'

const props = defineProps<{ body: string }>()
const document = computed(() => parseContentDocument(props.body))
</script>

<template>
  <ContentBlocks v-if="document.kind === 'blocks'" :blocks="document.blocks" />
  <text v-else-if="document.kind === 'text'" class="body-text" user-select>{{ document.text }}</text>
  <text v-else class="body-empty">内容暂时无法展示，请稍后重试。</text>
</template>

<style scoped lang="scss">
.body-text {
  display: block;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.body-empty {
  display: block;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
  color: $text-secondary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
}
</style>
