<script setup lang="ts">
import ArticleDetail from '../../components/ArticleDetail.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useDetailPage } from '../../composables/useDetailPage'

const { state, load } = useDetailPage(true)
</script>

<template>
  <AppPageContainer title="新闻详情" back>
    <ArticleDetail :state="state" @retry="load" />
  </AppPageContainer>
</template>
