<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import EnvBadge from '@/components/EnvBadge.vue'
import { ROLE_LABEL } from '@/lib/dict'
import { useSessionStore } from '@/stores/session'

const route = useRoute()
const session = useSessionStore()

const from = computed(() => (typeof route.query.from === 'string' ? route.query.from : ''))
const roles = computed(() => session.roles.map((role) => ROLE_LABEL[role] ?? role).join('、') || '—')
</script>

<template>
  <div class="wrap">
    <div class="card panel">
      <span class="code">403</span>
      <h1>当前账号无此权限</h1>
      <p class="desc">
        这个页面需要更高的角色权限。权限由服务端判定，如果你认为这是误判，请联系项目负责人调整账号角色。
      </p>

      <dl class="facts">
        <div>
          <dt>当前账号</dt>
          <dd>{{ session.user?.username ?? '—' }}</dd>
        </div>
        <div>
          <dt>当前角色</dt>
          <dd>{{ roles }}</dd>
        </div>
        <div>
          <dt>环境</dt>
          <dd><EnvBadge /></dd>
        </div>
        <div v-if="from">
          <dt>尝试访问</dt>
          <dd class="mono">{{ from }}</dd>
        </div>
      </dl>

      <div class="actions">
        <RouterLink v-if="session.canReadContent" :to="{ name: 'contents' }" class="btn btn-primary">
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
  max-width: 520px;
  padding: 32px;
  text-align: left;
}

.code {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--danger);
  background: var(--danger-soft);
  border: 1px solid var(--danger-line);
  padding: 2px 8px;
  border-radius: 999px;
}

h1 {
  margin-top: 14px;
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.desc {
  margin-top: 8px;
  font-size: 13.5px;
  color: var(--text-muted);
  line-height: 1.7;
}

.facts {
  margin: 22px 0 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface-muted);
}

dt {
  font-size: 11.5px;
  color: var(--text-faint);
}

dd {
  margin: 2px 0 0;
  font-size: 13px;
  word-break: break-all;
}

.actions {
  margin-top: 22px;
  display: flex;
  gap: 10px;
}
</style>
