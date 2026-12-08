<script setup lang="ts">
import ContentListBody from '../../components/ContentListBody.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useListPage } from '../../composables/useListPage'

const { title, list } = useListPage(true)
</script>

<template>
  <AppPageContainer :title="title">
    <ContentListBody :list="list" news />
  </AppPageContainer>
</template>
