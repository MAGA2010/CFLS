<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  buildMonthGrid,
  groupItemsByDate,
  monthLabel,
  shiftMonth,
  sortItems,
  todayKey,
  weekdayLabels,
  type CalendarItem,
  type YearMonth,
} from '../lib/calendar';
import { addScheduleToPhoneCalendar } from '../lib/phoneCalendar';

/**
 * 校历月历视图（独立组件）。
 *
 * 数据只来自已发布内容里的 schedule 块；不发起任何请求。
 * 服务端日程契约未就绪时，本组件仍可用于真实内容块数据。
 */
const props = defineProps<{
  items: CalendarItem[];
}>();

const grouped = computed(() => groupItemsByDate(props.items));

function initialMonth(): YearMonth {
  const first = sortItems(props.items)[0];
  if (first) {
    const [year, month] = first.date.split('-').map(Number);
    if (year && month) {
      return { year, month };
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

const view = ref<YearMonth>(initialMonth());
const selected = ref<string>(todayKey());

watch(
  () => props.items,
  () => {
    view.value = initialMonth();
    const first = sortItems(props.items)[0];
    selected.value = first?.date ?? todayKey();
  },
);

const grid = computed(() => buildMonthGrid(view.value.year, view.value.month));
const label = computed(() => monthLabel(view.value.year, view.value.month));

function dayKey(day: number): string {
  const month = `${view.value.month}`.padStart(2, '0');
  const date = `${day}`.padStart(2, '0');
  return `${view.value.year}-${month}-${date}`;
}

function hasItems(day: number): boolean {
  return grouped.value.has(dayKey(day));
}

function selectDay(day: number) {
  selected.value = dayKey(day);
}

const selectedItems = computed(() => sortItems(grouped.value.get(selected.value) ?? []));

function move(delta: number) {
  view.value = shiftMonth(view.value, delta);
  selected.value = '';
}

function goToday() {
  const now = new Date();
  view.value = { year: now.getFullYear(), month: now.getMonth() + 1 };
  selected.value = todayKey(now);
}

async function addToCalendar(item: CalendarItem) {
  const result = await addScheduleToPhoneCalendar(item);
  if (result.kind === 'added') {
    uni.showToast({ title: '已添加到手机日历', icon: 'none' });
    return;
  }
  if (result.kind === 'copied') {
    uni.showToast({ title: '已复制日程文本，可手动添加', icon: 'none' });
    return;
  }
  if (result.kind === 'cancelled') {
    uni.showToast({ title: '已取消', icon: 'none' });
    return;
  }
  uni.showToast({ title: result.message, icon: 'none' });
}
</script>

<template>
  <view class="calendar" aria-label="校历月历视图">
    <view class="calendar-head">
      <button class="nav" aria-label="上个月" @tap="move(-1)">‹</button>
      <text class="month-label">{{ label }}</text>
      <button class="nav" aria-label="下个月" @tap="move(1)">›</button>
      <button class="today" @tap="goToday">今天</button>
    </view>

    <view class="weekdays" aria-hidden="true">
      <text v-for="weekday in weekdayLabels" :key="weekday" class="weekday">{{ weekday }}</text>
    </view>

    <view class="weeks">
      <view v-for="(week, weekIndex) in grid" :key="weekIndex" class="week">
        <view
          v-for="(day, dayIndex) in week"
          :key="dayIndex"
          class="day"
          :class="{
            'day-empty': day === null,
            'day-selected': day !== null && dayKey(day) === selected,
            'day-has-item': day !== null && hasItems(day),
          }"
          :aria-label="day === null ? undefined : `${day} 日${hasItems(day) ? '，有日程' : ''}`"
          @tap="day !== null && selectDay(day)"
        >
          <text v-if="day !== null" class="day-number">{{ day }}</text>
          <view v-if="day !== null && hasItems(day)" class="day-dot" />
        </view>
      </view>
    </view>

    <view v-if="selectedItems.length > 0" class="selected-list">
      <text class="selected-title">{{ selected || '当天' }} 的日程</text>
      <view v-for="(item, index) in selectedItems" :key="`${item.date}-${index}`" class="schedule-row">
        <view class="schedule-main">
          <text class="schedule-time">{{ item.time || '全天' }}</text>
          <text class="schedule-title">{{ item.title }}</text>
          <text v-if="item.location" class="schedule-meta">地点：{{ item.location }}</text>
          <text v-if="item.note" class="schedule-meta">{{ item.note }}</text>
        </view>
        <button class="add-button" :aria-label="`将${item.title}添加到手机日历`" @tap="addToCalendar(item)">
          添加到日历
        </button>
      </view>
    </view>
    <view v-else class="selected-empty">
      <text>{{ selected ? '当天没有已发布的日程。' : '选择日期查看当天日程。' }}</text>
    </view>

    <text class="calendar-note">月历数据只来自已发布内容；添加到手机日历失败时自动降级为复制日程文本。</text>
  </view>
</template>

<style scoped lang="scss">
.calendar {
  background: $surface;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  padding: $space-3;
}

.calendar-head {
  display: flex;
  align-items: center;
  gap: $space-2;
  margin-bottom: $space-2;
}

.nav,
.today,
.add-button {
  min-height: 64rpx;
  margin: 0;
  padding: 0 $space-3;
  font-size: $font-caption;
  line-height: 64rpx;
  background: $bg-page;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  color: $text-primary;
}

.nav {
  width: 64rpx;
  padding: 0;
  font-size: 32rpx;
  text-align: center;
}

.month-label {
  flex: 1;
  font-size: $font-body;
  font-weight: 600;
  color: $text-primary;
}

.weekdays,
.week {
  display: flex;
}

.weekday {
  flex: 1;
  text-align: center;
  font-size: $font-caption;
  color: $text-secondary;
  padding: $space-1 0;
}

.week {
  min-height: 88rpx;
}

.day {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  border-radius: $radius-md;
  color: $text-primary;
}

.day-empty {
  color: transparent;
}

.day-selected {
  background: $brand-wash;
  color: $brand-ink;
}

.day-number {
  font-size: $font-caption;
}

.day-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: $brand;
}

.selected-list {
  margin-top: $space-2;
  border-top: $border-hairline solid $border;
  padding-top: $space-2;
}

.selected-title {
  display: block;
  font-size: $font-caption;
  color: $text-secondary;
  margin-bottom: $space-1;
}

.schedule-row {
  display: flex;
  align-items: flex-start;
  gap: $space-2;
  padding: $space-2 0;
  border-bottom: $border-hairline solid $border;
}

.schedule-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.schedule-time {
  font-size: $font-caption;
  color: $brand-ink;
}

.schedule-title {
  font-size: $font-body;
  color: $text-primary;
}

.schedule-meta {
  font-size: $font-caption;
  color: $text-secondary;
}

.add-button {
  flex: 0 0 auto;
  min-height: 72rpx;
  line-height: 72rpx;
}

.selected-empty {
  margin-top: $space-2;
  font-size: $font-caption;
  color: $text-secondary;
  text-align: center;
  padding: $space-2 0;
}

.calendar-note {
  display: block;
  margin-top: $space-2;
  font-size: $font-caption;
  color: $text-secondary;
  line-height: $leading-body;
}
</style>
