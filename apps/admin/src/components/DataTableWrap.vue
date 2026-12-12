<script setup lang="ts">
withDefaults(defineProps<{ minWidth?: number }>(), { minWidth: 900 })
</script>

<template>
  <div class="table-wrap">
    <table class="table" :style="{ minWidth: `${minWidth}px` }">
      <slot />
    </table>
  </div>
</template>
