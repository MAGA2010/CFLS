<script setup lang="ts">
import type { TableBlock } from '../../lib/contentBlocks'

defineProps<{ block: TableBlock }>()
</script>

<template>
  <view class="block" role="group" aria-label="表格">
    <text v-if="block.title" class="block-title">{{ block.title }}</text>
    <scroll-view class="table-scroll" scroll-x aria-label="可横向滚动的表格">
      <view class="table" :style="{ minWidth: 'calc(100% + ' + Math.max(0, block.columns.length - 2) * 120 + 'rpx)' }">
        <view class="table-row table-head">
          <text
            v-for="(column, index) in block.columns"
            :key="index"
            class="table-cell table-head-cell"
          >{{ column }}</text>
        </view>
        <view v-for="(row, rowIndex) in block.rows" :key="rowIndex" class="table-row">
          <text
            v-for="(cell, cellIndex) in row"
            :key="cellIndex"
            class="table-cell"
            user-select
          >{{ cell }}</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<style scoped lang="scss">
.block { display: flex; flex-direction: column; gap: $space-2; min-width: 0; }
.block-title {
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 700;
}
.table-scroll { width: 100%; min-width: 0; }
.table {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
}
.table-row {
  display: flex;
  border-bottom: $border-hairline solid $border;
}
.table-row:last-child { border-bottom: 0; }
.table-head { background: $brand-wash; }
.table-cell {
  flex: 1 1 0;
  min-width: 150rpx;
  padding: $space-2;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.table-head-cell { color: $brand-ink; font-weight: 650; }
</style>
