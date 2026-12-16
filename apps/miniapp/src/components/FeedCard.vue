<script setup lang="ts">
import type { ContentSummary } from '../api/public'
import { openDetail } from '../lib/routes'
import ArticleCard from './ArticleCard.vue'

defineProps<{ article: ContentSummary; lead?: boolean }>()
</script>

<template>
  <button class="feed-card" :aria-label="article.title" role="button" tabindex="0" hover-class="pressed"
    @keydown.enter.stop.prevent="openDetail(article.id, article.type === 'news')" @keydown.space.stop.prevent="openDetail(article.id, article.type === 'news')"
      @tap="openDetail(article.id, article.type === 'news')">
    <ArticleCard :article="article" :lead="lead" in-feed />
  </button>
</template>

<style scoped>
.feed-card { width: 100%; padding: 0; background: transparent; text-align: left; white-space: normal; }
.feed-card::after { border: 0; }
.feed-card:focus-visible { outline: 2px solid #154e87; outline-offset: -2px; }
.pressed { opacity: .75; }
</style>
