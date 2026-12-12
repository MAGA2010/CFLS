<script setup lang="ts">
defineProps<{ error?: string }>()
</script>

<template>
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
</template>

<style scoped>
.field-error {
  font-size: 12.5px;
  color: var(--danger);
  line-height: 1.4;
}
</style>
