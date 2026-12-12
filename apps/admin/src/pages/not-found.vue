<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useSessionStore } from '@/stores/session'

const session = useSessionStore()
</script>

<template>
  <div class="wrap">
    <div class="card panel">
      <span class="code">404</span>
      <h1>页面不存在</h1>
      <p class="desc">这个地址没有对应的页面，可能是链接过期或输入有误。</p>
      <div class="actions">
        <RouterLink v-if="session.isAuthenticated && session.canReadContent" :to="{ name: 'contents' }" class="btn btn-primary">
          返回内容列表
        </RouterLink>
        <RouterLink v-else :to="{ name: 'login' }" class="btn">返回登录</RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px;
}

.panel {
  width: 100%;
  max-width: 460px;
  padding: 32px;
}

.code {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  background: var(--surface-sunken);
  border: 1px solid var(--border);
  padding: 2px 8px;
  border-radius: 999px;
}

h1 {
  margin-top: 14px;
  font-size: 22px;
  font-weight: 650;
}

.desc {
  margin-top: 8px;
  font-size: 13.5px;
  color: var(--text-muted);
}

.actions {
  margin-top: 22px;
}
</style>
