<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EnvBadge from '@/components/EnvBadge.vue'
import { ApiError } from '@/api/client'
import { describeError } from '@/lib/errors'
import { useSessionStore } from '@/stores/session'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')
const usernameInput = ref<HTMLInputElement | null>(null)

const hostWarning = computed(
  () => typeof window !== 'undefined' && window.location.hostname !== '127.0.0.1',
)

function safeRedirect(): string | { name: 'contents' } {
  const value = route.query.redirect
  if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) return value
  return { name: 'contents' }
}

async function submit(): Promise<void> {
  if (loading.value) return
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = '请输入用户名和密码'
    return
  }
  loading.value = true
  try {
    await session.login(username.value.trim(), password.value)
    await router.replace(safeRedirect())
  } catch (cause) {
    error.value = describeError(cause)
    if (cause instanceof ApiError && cause.code === 'CSRF_INVALID' && hostWarning.value) {
      error.value = '登录来源不被信任：请用 127.0.0.1 打开本页面，不要用 localhost 或局域网地址'
    }
    password.value = ''
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  usernameInput.value?.focus()
})
</script>

<template>
  <div class="login">
    <section class="aside">
      <div class="aside-top">
        <span class="mark">CF</span>
        <span class="mark-text">成都外国语学校国际部</span>
      </div>

      <div class="aside-body">
        <h1>内容管理后台</h1>
        <p class="lede">
          编辑、审核与发布学校栏目内容。发布后的内容会同步到微信小程序与公开接口。
        </p>
        <ul class="points">
          <li><span class="num">01</span>草稿、送审、审核、发布全流程留痕</li>
          <li><span class="num">02</span>按角色分配权限，审核与发布分离</li>
          <li><span class="num">03</span>所有操作写入审计记录，可追溯</li>
        </ul>
      </div>

      <p class="aside-foot">
        本系统当前为候选版本，仅使用合成数据，不含真实师生信息。
      </p>
    </section>

    <section class="panel">
      <div class="panel-inner">
        <div class="panel-head">
          <h2>登录</h2>
          <EnvBadge />
        </div>
        <p class="sub">请使用学校分配的内容管理账号登录。</p>

        <form class="form" novalidate @submit.prevent="submit">
          <div class="field">
            <label class="label" for="username">用户名</label>
            <input
              id="username"
              ref="usernameInput"
              v-model="username"
              class="input"
              type="text"
              autocomplete="username"
              :disabled="loading"
              placeholder="例如 demo-editor"
            />
          </div>

          <div class="field">
            <label class="label" for="password">密码</label>
            <div class="password">
              <input
                id="password"
                v-model="password"
                class="input"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                :disabled="loading"
              />
              <button
                type="button"
                class="toggle"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
              >
                {{ showPassword ? '隐藏' : '显示' }}
              </button>
            </div>
          </div>

          <p v-if="error" class="error" role="alert">{{ error }}</p>

          <button type="submit" class="btn btn-primary submit" :disabled="loading">
            {{ loading ? '登录中…' : '登录' }}
          </button>
        </form>

        <p v-if="hostWarning" class="host-warning">
          当前地址不是 127.0.0.1。后端只信任 http://127.0.0.1:5173，请改用该地址打开。
        </p>

        <p class="foot">
          测试账号由后端种子命令生成，密码只在生成时打印一次。
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  background: var(--surface);
}

.aside {
  display: flex;
  flex-direction: column;
  padding: 34px 44px;
  background: linear-gradient(158deg, #0f5c63 0%, #0b4149 62%, #082e34 100%);
  color: #eaf3f3;
  position: relative;
  overflow: hidden;
}

.aside::after {
  content: '';
  position: absolute;
  right: -120px;
  bottom: -140px;
  width: 380px;
  height: 380px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 0 0 60px rgba(255, 255, 255, 0.04), 0 0 0 130px rgba(255, 255, 255, 0.025);
}

.aside-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 12px;
  font-weight: 700;
}

.mark-text {
  font-size: 13px;
  letter-spacing: 0.04em;
  opacity: 0.9;
}

.aside-body {
  margin-top: auto;
  margin-bottom: auto;
  max-width: 460px;
  position: relative;
  z-index: 1;
}

h1 {
  font-size: 34px;
  line-height: 1.2;
  font-weight: 620;
  letter-spacing: -0.02em;
}

.lede {
  margin-top: 14px;
  font-size: 14px;
  line-height: 1.75;
  color: rgba(234, 243, 243, 0.78);
}

.points {
  margin: 26px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.points li {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-size: 13px;
  color: rgba(234, 243, 243, 0.86);
}

.num {
  font-family: var(--font-mono);
  font-size: 11px;
  color: rgba(234, 243, 243, 0.45);
}

.aside-foot {
  font-size: 11.5px;
  line-height: 1.6;
  color: rgba(234, 243, 243, 0.55);
  max-width: 420px;
  position: relative;
  z-index: 1;
}

.panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  background: var(--bg);
}

.panel-inner {
  width: 100%;
  max-width: 380px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

h2 {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.sub {
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-muted);
}

.form {
  margin-top: 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.password {
  position: relative;
}

.password .input {
  padding-right: 58px;
}

.toggle {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  background: none;
  color: var(--text-muted);
  font-size: 12px;
  padding: 4px 6px;
  cursor: pointer;
  border-radius: 4px;
}

.toggle:hover {
  color: var(--accent);
  background: var(--accent-soft);
}

.submit {
  height: 40px;
  margin-top: 4px;
  font-size: 14px;
}

.error {
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--danger-line);
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 12.5px;
}

.host-warning {
  margin-top: 14px;
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--warn-line);
  background: var(--warn-soft);
  color: var(--warn);
  font-size: 12px;
  line-height: 1.55;
}

.foot {
  margin-top: 22px;
  font-size: 11.5px;
  color: var(--text-faint);
  line-height: 1.6;
}

@media (max-width: 900px) {
  .login {
    grid-template-columns: 1fr;
  }

  .aside {
    display: none;
  }
}
</style>
