<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Check, UserPlus } from '@lucide/vue'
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
  confirmPassword: '',
  captcha: '',
  agreement: false,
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

const loginLink = computed(() => ({
  path: '/login',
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
  if (!/^[A-Za-z0-9_]{4,32}$/.test(form.username.trim())) {
    errors.username = '用户名需为 4 至 32 位字母、数字或下划线'
  }
  if (!form.password) errors.password = '请设置密码'
  else if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    errors.password = '密码至少 8 位，并同时包含字母和数字'
  }
  if (form.confirmPassword !== form.password) errors.confirmPassword = '两次输入的密码不一致'
  if (!form.captcha) errors.captcha = '请输入图形验证码'
  if (!form.agreement) errors.agreement = '请先阅读并同意用户协议与隐私说明'
  return Object.keys(errors).length === 0
}

async function submit() {
  if (!validate() || submitting.value) return
  submitting.value = true
  try {
    await authStore.register({
      username: form.username.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword,
      captchaId: captchaId.value,
      captchaCode: form.captcha,
    })
    showToast('账号创建成功，正在进入毛球研究所', 'success')
    await router.push(redirect.value)
  } catch (error) {
    if (error?.code === 400) {
      errors.captcha = error.message
    } else {
      errors.form = error?.message || '注册失败，请稍后重试'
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
    eyebrow="JOIN MAOQIU LAB"
    title="一起更懂它。"
    description="创建账号后，可以建立宠物档案，保存收藏，并获得更贴合当前宠物的商品推荐。"
  >
    <form class="auth-form" novalidate @submit.prevent="submit">
      <AuthField
        v-model="form.username"
        label="用户名"
        placeholder="4–32 位字母、数字或下划线"
        autocomplete="username"
        :error="errors.username"
      />
      <AuthField
        v-model="form.password"
        label="设置密码"
        type="password"
        placeholder="至少 8 位，包含字母和数字"
        autocomplete="new-password"
        :error="errors.password"
      />
      <AuthField
        v-model="form.confirmPassword"
        label="确认密码"
        type="password"
        placeholder="再次输入密码"
        autocomplete="new-password"
        :error="errors.confirmPassword"
      />
      <CaptchaField
        v-model="form.captcha"
        :image="captchaImage"
        :error="errors.captcha"
        @refresh="refreshCaptcha"
      />

      <label class="agreement-row">
        <span class="custom-checkbox" :class="{ checked: form.agreement }">
          <input v-model="form.agreement" type="checkbox" />
          <Check v-if="form.agreement" :size="13" aria-hidden="true" />
        </span>
        <span>
          我已阅读并同意
          <span class="agreement-link">《用户协议》</span>
          与
          <span class="agreement-link">《隐私说明》</span>
        </span>
      </label>
      <p v-if="errors.agreement" class="agreement-error">{{ errors.agreement }}</p>
      <p v-if="errors.form" class="form-error">{{ errors.form }}</p>

      <button class="submit-button" type="submit" :disabled="submitting">
        <UserPlus v-if="!submitting" :size="18" aria-hidden="true" />
        <span v-else class="spinner" aria-hidden="true"></span>
        {{ submitting ? '正在创建账号…' : '注册账号' }}
        <ArrowRight v-if="!submitting" :size="18" aria-hidden="true" />
      </button>
    </form>

    <div class="auth-footer">
      <span>已经有账号？</span>
      <RouterLink :to="loginLink">返回登录</RouterLink>
    </div>
  </AuthShell>
</template>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 24px;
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

.agreement-row {
  align-items: flex-start;
  color: var(--muted-ink);
  cursor: pointer;
  display: flex;
  font-size: 11.5px;
  gap: 9px;
  line-height: 1.7;
}

.custom-checkbox {
  align-items: center;
  background: var(--canvas);
  border: 1px solid var(--line);
  border-radius: 5px;
  color: #fff;
  display: flex;
  flex-shrink: 0;
  height: 18px;
  justify-content: center;
  margin-top: 1px;
  position: relative;
  width: 18px;
}

.custom-checkbox.checked {
  background: var(--ink);
  border-color: var(--ink);
}

.custom-checkbox input {
  height: 100%;
  inset: 0;
  opacity: 0;
  position: absolute;
  width: 100%;
}

.agreement-link {
  color: var(--coral-ink);
  font-weight: 800;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.agreement-error {
  color: #a83725;
  font-size: 12px;
  margin: -8px 0 0 27px;
}

.form-error {
  color: #a83725;
  font-size: 12px;
  margin: -6px 0 0;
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
  margin-top: 22px;
  padding-top: 18px;
}

.auth-footer a {
  color: var(--coral-ink);
  font-weight: 900;
  text-decoration: none;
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
}

@media (max-height: 900px) and (min-width: 981px) {
  .auth-form {
    gap: 6px;
    margin-top: 10px;
  }

  .auth-form :deep(label) {
    font-size: 12px;
    margin-bottom: 5px;
  }

  .auth-form :deep(.captcha-card img) {
    height: 34px;
  }

  .agreement-row {
    font-size: 11px;
    line-height: 1.45;
  }

  .submit-button {
    min-height: 42px;
  }

  .auth-footer {
    margin-top: 8px;
    padding-top: 8px;
  }
}
</style>
