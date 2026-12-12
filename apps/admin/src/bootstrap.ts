import { createPinia, type Pinia } from 'pinia'
import { createApp, type App as VueApp } from 'vue'
import type { Router, RouterHistory } from 'vue-router'
import App from './App.vue'
import { setUnauthorizedHandler } from './api/client'
import { createAppRouter } from './router'
import { useSessionStore } from './stores/session'

export interface AdminApp {
  app: VueApp<Element>
  pinia: Pinia
  router: Router
}

/**
 * The one wiring used by `main.ts` and by the end-to-end test.
 *
 * Keeping it in one place means the test exercises the same router, the same
 * session store and the same 401 handler as the browser build — a test that
 * assembled its own app would prove nothing about the real entry point.
 *
 * `history` is injectable only so a test can use memory history; the browser
 * build always uses `createWebHistory`.
 */
export function bootstrapAdmin(options: { history?: RouterHistory } = {}): AdminApp {
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)

  const router = createAppRouter(options.history)
  app.use(router)

  // A 401 from any endpoint clears identity and returns to the login page with a
  // redirect back to where the user was. The login page itself never loops.
  setUnauthorizedHandler(() => {
    const session = useSessionStore(pinia)
    if (session.status !== 'authenticated') return
    session.clear()
    const current = router.currentRoute.value
    if (current.name === 'login') return
    void router.replace({
      name: 'login',
      query: current.fullPath && current.fullPath !== '/' ? { redirect: current.fullPath } : {},
    })
  })

  return { app, pinia, router }
}
