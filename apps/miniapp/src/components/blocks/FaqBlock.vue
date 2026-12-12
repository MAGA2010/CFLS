<script setup lang="ts">
import { ref } from 'vue'
import type { FaqBlock } from '../../lib/contentBlocks'

defineProps<{ block: FaqBlock }>()
const opened = ref<number | null>(null)

function toggle(index: number) {
  opened.value = opened.value === index ? null : index
}
</script>

<template>
  <view class="block" role="group" aria-label="折叠问答">
    <text v-if="block.title" class="block-title">{{ block.title }}</text>
    <view class="faq">
      <view v-for="(item, index) in block.items" :key="index" class="faq-item">
        <button
          class="faq-question"
          hover-class="faq-pressed"
          :aria-expanded="opened === index"
          @tap="toggle(index)"
        >
          <text class="faq-question-text">{{ item.question }}</text>
          <text class="faq-indicator" aria-hidden="true">{{ opened === index ? '−' : '+' }}</text>
        </button>
        <text v-if="opened === index" class="faq-answer" user-select>{{ item.answer }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.block { display: flex; flex-direction: column; gap: $space-2; min-width: 0; }
.block-title {
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 700;
}
.faq { overflow: hidden; border: $border-hairline solid $border; border-radius: $radius-md; }
.faq-item { border-bottom: $border-hairline solid $border; }
.faq-item:last-child { border-bottom: 0; }
.faq-question {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $space-2;
  width: 100%;
  min-height: $tap-min-height;
  margin: 0;
  padding: $space-2 $space-3;
  background: $surface;
  color: $text-primary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 650;
  line-height: 1.45;
  text-align: left;
  white-space: normal;
}
.faq-question::after { border: 0; }
.faq-pressed { background: $brand-wash; }
.faq-question-text { min-width: 0; overflow-wrap: anywhere; }
.faq-indicator { flex: 0 0 auto; color: $brand-ink; font-weight: 700; }
.faq-answer {
  display: block;
  padding: 0 $space-3 $space-3;
  color: $text-secondary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
