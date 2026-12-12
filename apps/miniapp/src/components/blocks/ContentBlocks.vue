<script setup lang="ts">
import type { ContentBlock } from '../../lib/contentBlocks'
import FaqBlock from './FaqBlock.vue'
import HeadingBlock from './HeadingBlock.vue'
import ImageGroupBlock from './ImageGroupBlock.vue'
import ParagraphBlock from './ParagraphBlock.vue'
import ScheduleBlock from './ScheduleBlock.vue'
import TableBlock from './TableBlock.vue'
import TimelineBlock from './TimelineBlock.vue'

defineProps<{ blocks: ContentBlock[] }>()
</script>

<template>
  <view class="content-blocks">
    <template v-for="(block, index) in blocks" :key="index">
      <ParagraphBlock v-if="block.type === 'paragraph'" :block="block" />
      <HeadingBlock v-else-if="block.type === 'heading'" :block="block" />
      <TimelineBlock v-else-if="block.type === 'timeline'" :block="block" />
      <FaqBlock v-else-if="block.type === 'faq'" :block="block" />
      <ImageGroupBlock v-else-if="block.type === 'imageGroup'" :block="block" />
      <TableBlock v-else-if="block.type === 'table'" :block="block" />
      <ScheduleBlock v-else-if="block.type === 'schedule'" :block="block" />
    </template>
  </view>
</template>

<style scoped lang="scss">
.content-blocks {
  display: flex;
  flex-direction: column;
  gap: $space-3;
  min-width: 0;
}
</style>
