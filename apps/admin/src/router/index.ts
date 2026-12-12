import { createRouter, createWebHistory, type RouteRecordRaw, type RouterHistory } from 'vue-router'
import type { Role } from '@/api/types'
import { useSessionStore } from '@/stores/session'

declare module 'vue-router' {
  interface RouteMeta {
    /** Reachable without a session (login, 403, 404). */
    public?: boolean
    /** Roles allowed to see the page; empty means any authenticated user. */
    roles?: Role[]
    title?: string
  }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/login.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    name: 'home',
    component: () => import('@/layouts/AppLayout.vue'),
    children: [
      {
        path: 'contents',
        name: 'contents',
        component: () => import('@/pages/contents/list.vue'),
        meta: { roles: ['editor', 'reviewer', 'admin'], title: '内容列表' },
      },
      {
        path: 'contents/new',
        name: 'contentNew',
        component: () => import('@/pages/contents/edit.vue'),
        meta: { roles: ['editor', 'admin'], title: '新建内容' },
      },
      {
        path: 'contents/:id',
        name: 'contentEdit',
        component: () => import('@/pages/contents/edit.vue'),
        // Reviewers may open the page read-only: they must read the body before
        // approving. Editing stays limited to the author (draft) and admins.
        meta: { roles: ['editor', 'reviewer', 'admin'], title: '内容详情' },
      },
      {
        path: 'contents/:id/history',
        name: 'contentHistory',
        component: () => import('@/pages/contents/history.vue'),
        meta: { roles: ['editor', 'reviewer', 'admin'], title: '修订历史' },
      },
      {
        path: 'inquiries',
        name: 'inquiries',
        component: () => import('@/pages/inquiries/index.vue'),
        meta: { roles: ['admissions', 'admin'], title: '测试咨询' },
      },
      {
        path: 'audit',
        name: 'audit',
        component: () => import('@/pages/audit/index.vue'),
        meta: { roles: ['admin'], title: '审计记录' },
      },
    ],
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/pages/forbidden.vue'),
    meta: { public: true, title: '无权限' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'notFound',
    component: () => import('@/pages/not-found.vue'),
    meta: { public: true, title: '页面不存在' },
  },
]

export function createAppRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({ history, routes })

  router.beforeEach(async (to) => {
    const session = useSessionStore()

    // Wait for the one-time session probe before deciding anything.
    if (session.status === 'unknown') await session.restore()

    if (session.isAuthenticated && (to.name === 'login' || to.name === 'home')) {
      if (session.canReadContent) return { name: 'contents' }
      if (session.canReadInquiries) return { name: 'inquiries' }
      return { name: 'forbidden' }
    }
    if (to.meta.public) return true

    if (!session.isAuthenticated) {
      const redirect = to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : {}
      return { name: 'login', query: redirect }
    }

    const allowed = to.meta.roles
    if (allowed && allowed.length > 0 && !session.hasAnyRole(allowed)) {
      return { name: 'forbidden', query: { from: to.fullPath } }
    }
    return true
  })

  router.afterEach((to) => {
    const title = to.meta.title
    document.title = title ? `${title} · 内容管理` : '内容管理 · 成都外国语学校国际部'
  })

  return router
}
