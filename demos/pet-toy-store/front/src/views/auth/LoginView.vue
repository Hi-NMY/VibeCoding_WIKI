<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, LockKeyhole, ShieldCheck } from '@lucide/vue'
import AuthShell from '@/components/auth/AuthShell.vue'
import AuthField from '@/components/auth/AuthField.vue'
import CaptchaField from '@/components/auth/CaptchaField.vue'
import { showToast } from '@/composables/useToast'
import { getCaptcha } from '@/api/auth/session'
import { useAuthStore } from '@/store/modules/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  username: '',
  password: '',
  captcha: '',
  remember: true,
})
const errors = reactive({})
const submitting = ref(false)
const captchaLoading = ref(false)
const captchaId = ref('')
const captchaImage = ref('')

const redirect = computed(() => {
  const value = String(route.query.redirect || '')
  return value.startsWith('/') && !value.startsWith('//') ? value : '/'
})

const registerLink = computed(() => ({
  path: '/register',
  query: redirect.value !== '/' ? { redirect: redirect.value } : {},
}))

async function refreshCaptcha() {
  if (captchaLoading.value) return
  captchaLoading.value = true
  try {
    const captcha = await getCaptcha()
    captchaId.value = captcha.captchaId
    captchaImage.value = captcha.imageDataUrl
    form.captcha = ''
  } catch (error) {
    showToast(error?.message || '验证码加载失败', 'default')
  } finally {
    captchaLoading.value = false
  }
}

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key])
  if (!form.username.trim()) errors.username = '请输入用户名'
  else if (!/^[A-Za-z0-9_]{4,32}$/.test(form.username.trim())) {
    errors.username = '用户名需为 4 至 32 位字母、数字或下划线'
  }
  if (!form.password) errors.password = '请输入密码'
  else if (form.password.length < 8) errors.password = '密码至少需要 8 位'
  if (!form.captcha) errors.captcha = '请输入图形验证码'
  return Object.keys(errors).length === 0
}

async function submit() {
  if (!validate() || submitting.value) return
  submitting.value = true
  try {
    await authStore.login({
      username: form.username.trim(),
      password: form.password,
      captchaId: captchaId.value,
      captchaCode: form.captcha,
      remember: form.remember,
    })
    showToast('登录成功，正在前往你的页面', 'success')
    await router.push(redirect.value)
  } catch (error) {
    if (error?.code === 400) {
      errors.captcha = error.message
    } else {
      errors.form = error?.message || '登录失败，请稍后重试'
    }
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(refreshCaptcha)
</script>

<template>
  <AuthShell
    eyebrow="WELCOME BACK"
    title="欢迎回来。"
    description="登录后切换当前宠物、继续收藏和购物袋，也能查看订单与售后进度。"
  >
    <form class="auth-form" novalidate @submit.prevent="submit">
      <AuthField
        v-model="form.username"
        label="用户名"
        placeholder="请输入用户名"
        autocomplete="username"
        :error="errors.username"
      />
      <AuthField
        v-model="form.password"
        label="密码"
        type="password"
        placeholder="请输入密码"
        autocomplete="current-password"
        :error="errors.password"
      />
      <CaptchaField
        v-model="form.captcha"
        :image="captchaImage"
        :error="errors.captcha"
        @refresh="refreshCaptcha"
      />

      <div class="form-options">
        <label class="remember-row">
          <input v-model="form.remember" type="checkbox" />
          <span>在这台设备上保持登录</span>
        </label>
      </div>

      <p v-if="errors.form" class="form-error">{{ errors.form }}</p>

      <button class="submit-button" type="submit" :disabled="submitting">
        <LockKeyhole v-if="!submitting" :size="18" aria-hidden="true" />
        <span v-else class="spinner" aria-hidden="true"></span>
        {{ submitting ? '正在登录…' : '登录' }}
        <ArrowRight v-if="!submitting" :size="18" aria-hidden="true" />
      </button>
    </form>

    <div class="auth-footer">
      <span>还没有账号？</span>
      <RouterLink :to="registerLink">立即注册</RouterLink>
    </div>

    <div class="safety-note">
      <ShieldCheck :size="18" aria-hidden="true" />
        <span>登录后可同步宠物档案、收藏和订单进度。</span>
    </div>
  </AuthShell>
  <aside class="demo-account-note" aria-label="体验账号信息">
    <strong>体验账号</strong>
    <span>账号：demo_user</span>
    <span>密码：User123456</span>
  </aside>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 26px;
}

.auth-form :deep(label) {
  font-size: 12px;
  margin-bottom: 7px;
}

.auth-form :deep(input),
.auth-form :deep(.captcha-card) {
  min-height: var(--auth-control-height);
}

.auth-form :deep(input) {
  font-size: var(--auth-control-font-size);
}

.auth-form :deep(.captcha-card img) {
  height: 40px;
}

.form-options {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.remember-row {
  align-items: center;
  color: var(--muted-ink);
  cursor: pointer;
  display: inline-flex;
  font-size: 12px;
  gap: 8px;
}

.remember-row input {
  accent-color: var(--ink);
  height: 16px;
  width: 16px;
}

.submit-button {
  align-items: center;
  background: var(--ink);
  border: 0;
  border-radius: 9px;
  color: #fff;
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 15px;
  font-weight: 900;
  gap: 9px;
  justify-content: center;
  margin-top: 5px;
  min-height: 52px;
}

.submit-button:disabled {
  cursor: wait;
  opacity: 0.72;
}

.form-error {
  color: #a83725;
  font-size: 12px;
  margin: -6px 0 0;
}

.spinner {
  animation: spin 0.8s linear infinite;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-radius: 50%;
  border-top-color: #fff;
  height: 17px;
  width: 17px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.auth-footer {
  align-items: center;
  border-top: 1px solid var(--line);
  color: var(--muted-ink);
  display: flex;
  font-size: 13px;
  gap: 8px;
  margin-top: 28px;
  padding-top: 20px;
}

.auth-footer a {
  color: var(--coral-ink);
  font-weight: 900;
  text-decoration: none;
}

.safety-note {
  align-items: flex-start;
  background: rgba(104, 201, 190, 0.11);
  border-radius: 10px;
  color: var(--muted-ink);
  display: flex;
  font-size: 11px;
  gap: 9px;
  line-height: 1.6;
  margin-top: 18px;
  padding: 12px 13px;
}

.safety-note svg {
  color: #2f6f67;
  flex-shrink: 0;
  margin-top: 1px;
}

.demo-account-note {
  background: var(--sun);
  border: 1px solid rgba(37, 54, 69, 0.14);
  border-radius: 6px;
  bottom: 22px;
  box-shadow: 0 16px 36px rgba(37, 54, 69, 0.18);
  color: var(--ink);
  display: flex;
  flex-direction: column;
  font-size: 12px;
  gap: 5px;
  line-height: 1.45;
  padding: 15px 18px;
  position: fixed;
  right: 22px;
  transform: rotate(-1.5deg);
  width: 230px;
  z-index: 45;
}

.demo-account-note strong {
  font-size: 14px;
  margin-bottom: 3px;
}

@media (max-width: 620px) {
  .demo-account-note {
    margin: -4px auto 0;
    position: static;
    transform: rotate(-1deg);
    width: min(100%, 360px);
  }
}

@media (max-height: 1100px) and (min-width: 981px) {
  .auth-form {
    gap: 10px;
    margin-top: 20px;
  }

  .submit-button {
    min-height: 48px;
  }

  .auth-footer {
    margin-top: 18px;
    padding-top: 16px;
  }

  .safety-note {
    margin-top: 14px;
    padding-block: 10px;
  }
}

@media (max-height: 900px) and (min-width: 981px) {
  .auth-form {
    gap: 6px;
    margin-top: 12px;
  }

  .auth-form :deep(label) {
    font-size: 12px;
    margin-bottom: 5px;
  }

  .auth-form :deep(.captcha-card img) {
    height: 36px;
  }

  .remember-row {
    font-size: 11px;
  }

  .submit-button {
    min-height: 44px;
  }

  .auth-footer {
    margin-top: 8px;
    padding-top: 8px;
  }

  .safety-note {
    margin-top: 8px;
    padding: 8px 10px;
  }
}
</style>
