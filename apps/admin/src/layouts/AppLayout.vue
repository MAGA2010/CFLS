<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import EnvBadge from '@/components/EnvBadge.vue'
import { ROLE_LABEL } from '@/lib/dict'
import { useSessionStore } from '@/stores/session'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const ui = useUiStore()

const navItems = computed(() =>
  [
    { name: 'contents', label: '内容管理', icon: 'doc', show: session.canReadContent },
    { name: 'inquiries', label: '测试咨询', icon: 'inbox', show: session.canReadInquiries },
    { name: 'audit', label: '审计记录', icon: 'shield', show: session.canReadAudit },
  ].filter((item) => item.show),
)

interface Crumb {
  label: string
  to?: { name: 'contents' }
}

const crumbs = computed<Crumb[]>(() => {
  const name = String(route.name ?? '')
  const current = route.meta.title ?? ''
  if (name === 'contents') return [{ label: current || '内容管理' }]
  const section: Crumb[] = name.startsWith('content') ? [{ label: '内容管理', to: { name: 'contents' } }] : []
  return [...section, { label: current }].filter((crumb) => crumb.label)
})

const roleLabel = computed(() => ROLE_LABEL[session.primaryRole] ?? session.primaryRole)

async function onLogout(): Promise<void> {
  const confirmed = await ui.askConfirm({
    title: '退出登录？',
    description: '退出后需要重新输入账号密码才能继续操作。',
    confirmText: '退出',
  })
  if (!confirmed) return
  await session.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        <span class="mark" aria-hidden="true">CF</span>
        <span class="brand-text">
          <strong>内容管理</strong>
          <small>成都外国语学校国际部</small>
        </span>
      </div>

      <nav class="nav" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.name"
          :to="{ name: item.name }"
          class="nav-item"
          active-class="is-active"
        >
          <AppIcon :name="item.icon" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-foot">
        <EnvBadge />
        <p class="foot-note">所有演示数据均为合成数据，不含真实师生信息。</p>
      </div>
    </aside>

    <div class="main">
      <header class="topbar">
        <nav class="crumbs" aria-label="面包屑">
          <template v-for="(crumb, index) in crumbs" :key="index">
            <span v-if="index > 0" class="sep" aria-hidden="true">/</span>
            <RouterLink v-if="crumb.to" :to="crumb.to" class="crumb-link">{{ crumb.label }}</RouterLink>
            <span v-else class="crumb-current" aria-current="page">{{ crumb.label }}</span>
          </template>
        </nav>

        <div class="top-right">
          <div class="user">
            <span class="avatar" aria-hidden="true">{{ session.user?.username?.slice(0, 1).toUpperCase() }}</span>
            <span class="user-text">
              <span class="username">{{ session.user?.username }}</span>
              <span class="role">{{ roleLabel }}</span>
            </span>
          </div>
          <button type="button" class="btn btn-quiet btn-sm" @click="onLogout">
            <AppIcon name="logout" :size="16" />
            退出
          </button>
        </div>
      </header>

      <main class="content">
        <div class="content-inner">
          <RouterView />
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: var(--sidebar-w);
  flex: none;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-right: 1px solid var(--border);
  position: sticky;
  top: 0;
  height: 100vh;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 18px 16px;
  border-bottom: 1px solid var(--border);
}

.mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--accent);
  color: #fff;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.brand-text strong {
  font-size: 14px;
  font-weight: 650;
}

.brand-text small {
  font-size: 11px;
  color: var(--text-faint);
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 10px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 38px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  font-size: 13.5px;
  font-weight: 500;
  text-decoration: none;
  position: relative;
}

.nav-item:hover {
  background: var(--surface-muted);
  color: var(--text);
  text-decoration: none;
}

.nav-item.is-active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.nav-item.is-active::before {
  content: '';
  position: absolute;
  left: -10px;
  top: 9px;
  bottom: 9px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--accent);
}

.sidebar-foot {
  margin-top: auto;
  padding: 14px 16px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.foot-note {
  font-size: 11px;
  line-height: 1.5;
  color: var(--text-faint);
}

.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 58px;
  padding: 0 24px;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.crumbs {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: var(--text-faint);
  min-width: 0;
}

.sep {
  color: var(--border-strong);
}

.crumb-link {
  color: var(--text-muted);
  text-decoration: none;
}

.crumb-link:hover {
  color: var(--accent);
  text-decoration: none;
}

.crumb-current {
  color: var(--text);
  font-weight: 600;
}

.top-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 6px;
}

.avatar {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface-sunken);
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
}

.user-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.username {
  font-size: 12.5px;
  font-weight: 600;
}

.role {
  font-size: 11px;
  color: var(--text-faint);
}

.content {
  flex: 1;
  padding: 24px;
}

.content-inner {
  max-width: var(--content-max);
  margin: 0 auto;
}
</style>
