import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as api from '@/api'
import { setCsrfToken } from '@/api/client'
import type { Role, SessionUser } from '@/api/types'
import { ROLE_ORDER } from '@/lib/dict'

export type SessionStatus = 'unknown' | 'authenticated' | 'guest'

export const useSessionStore = defineStore('session', () => {
  const user = ref<SessionUser | null>(null)
  const status = ref<SessionStatus>('unknown')
  const lastRestoreFailed = ref(false)
  let restoring: Promise<void> | null = null

  const isAuthenticated = computed(() => status.value === 'authenticated' && user.value !== null)
  const roles = computed<Role[]>(() => user.value?.roles ?? [])
  const primaryRole = computed<Role>(() => ROLE_ORDER.find((role) => roles.value.includes(role)) ?? 'editor')
  const environment = computed(() => user.value?.environment ?? 'local')

  function hasRole(role: Role): boolean {
    return roles.value.includes(role)
  }

  function hasAnyRole(candidates: Role[]): boolean {
    return candidates.some((role) => roles.value.includes(role))
  }

  const canReadContent = computed(() => hasAnyRole(['editor', 'reviewer', 'admin']))
  const canCreateContent = computed(() => hasAnyRole(['editor', 'admin']))
  const canReadInquiries = computed(() => hasAnyRole(['admissions', 'admin']))
  const canReadAudit = computed(() => hasRole('admin'))

  /** Resolves the session once per app start; concurrent callers share the request. */
  async function restore(): Promise<void> {
    if (status.value === 'authenticated') return
    if (restoring) return restoring
    restoring = (async () => {
      try {
        const current = await api.me()
        user.value = current
        status.value = 'authenticated'
        lastRestoreFailed.value = false
      } catch {
        user.value = null
        status.value = 'guest'
      } finally {
        restoring = null
      }
    })()
    return restoring
  }

  async function login(username: string, password: string): Promise<void> {
    const result = await api.login(username, password)
    setCsrfToken(result.csrfToken)
    user.value = {
      id: result.id,
      username: result.username,
      roles: result.roles,
      environment: result.environment,
    }
    status.value = 'authenticated'
  }

  async function logout(): Promise<void> {
    try {
      await api.logout()
    } finally {
      clear()
    }
  }

  /** Drops every trace of the previous account: identity, roles and cached CSRF token. */
  function clear(): void {
    user.value = null
    status.value = 'guest'
    setCsrfToken('')
  }

  return {
    user,
    status,
    lastRestoreFailed,
    isAuthenticated,
    roles,
    primaryRole,
    environment,
    hasRole,
    hasAnyRole,
    canReadContent,
    canCreateContent,
    canReadInquiries,
    canReadAudit,
    restore,
    login,
    logout,
    clear,
  }
})
