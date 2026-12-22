<template>
  <AuthShell
    eyebrow="MEMBER ACCESS / 登录"
    title="会员登录"
    subtitle="登录后查看订单、收藏与个人偏好。"
  >
    <form class="auth-form" novalidate @submit.prevent="submitLogin">
      <label class="portal-field">
        <span>手机号</span>
        <input
          v-model.trim="form.phone"
          class="portal-input"
          type="tel"
          inputmode="numeric"
          maxlength="11"
          autocomplete="tel"
          placeholder="请输入 11 位手机号"
        />
        <small v-if="errors.phone" class="portal-field-error">{{ errors.phone }}</small>
      </label>

      <label class="portal-field">
        <span>密码</span>
        <div class="password-field">
          <input
            v-model="form.password"
            class="portal-input"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="请输入登录密码"
          />
          <button type="button" @click="showPassword = !showPassword">
            {{ showPassword ? '隐藏' : '显示' }}
          </button>
        </div>
        <small v-if="errors.password" class="portal-field-error">{{ errors.password }}</small>
      </label>

      <label class="portal-field">
        <span>图形验证码</span>
        <div class="captcha-field">
          <input
            v-model.trim="form.captcha"
            class="portal-input"
            type="text"
            maxlength="4"
            autocomplete="off"
            placeholder="输入右侧字符"
          />
          <button
            type="button"
            class="captcha-image"
            aria-label="刷新图形验证码"
            @click="refreshCaptcha"
          >
            <img v-if="captchaImage" :src="captchaImage" alt="图形验证码" />
            <span v-else>加载中</span>
          </button>
        </div>
        <small v-if="errors.captcha" class="portal-field-error">{{ errors.captcha }}</small>
      </label>

      <div class="auth-meta-row">
        <label class="remember-check">
          <input v-model="form.remember" type="checkbox" />
          <span>记住手机号</span>
        </label>
        <router-link to="/forgot-password">忘记密码</router-link>
      </div>

      <button
        class="portal-button portal-button-primary auth-submit"
        type="submit"
        :disabled="submitting"
      >
        {{ submitting ? '登录中' : '登录' }}
        <ArrowUpRight :size="17" :stroke-width="1.6" />
      </button>

      <p class="auth-switch">
        还没有账户？
        <router-link to="/register">创建账户</router-link>
      </p>
    </form>
  </AuthShell>

  <aside class="login-demo-note" aria-label="顾客端演示登录账号">
    <header>
      <span>DEMO ACCESS</span>
      <strong>演示登录账号</strong>
    </header>
    <dl>
      <div>
        <dt>常用顾客</dt>
        <dd><code>13800008206 / Customer123</code></dd>
      </div>
      <div>
        <dt>新用户</dt>
        <dd><code>13900009001 / Customer123</code></dd>
      </div>
    </dl>
  </aside>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowUpRight } from '@lucide/vue'

import AuthShell from '@/components/auth/AuthShell.vue'
import { useToast } from '@/composables/useToast'
import { getCustomerCaptcha, loginCustomerSession } from '@/api/auth/session'
import { useAuthStore } from '@/store/modules/auth'
import { safeFrontRedirect } from '@/services/auth-session'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { showToast } = useToast()
const showPassword = ref(false)
const captchaImage = ref('')
const submitting = ref(false)
const form = reactive({
  phone: '13800008206',
  password: '',
  captchaId: '',
  captcha: '',
  remember: true,
})
const errors = reactive({
  phone: '',
  password: '',
  captcha: '',
})

document.title = '登录 · 正式男士正装'

async function refreshCaptcha() {
  captchaImage.value = ''
  form.captcha = ''
  errors.captcha = ''
  try {
    const captcha = await getCustomerCaptcha()
    form.captchaId = captcha.captchaId
    captchaImage.value = captcha.imageBase64
    showToast('图形验证码已刷新')
  } catch {
    errors.captcha = '图形验证码加载失败，请稍后重试'
  }
}

async function submitLogin() {
  errors.phone = /^1\d{10}$/.test(form.phone) ? '' : '请输入正确的 11 位手机号'
  errors.password = form.password.length >= 8 ? '' : '密码至少需要 8 位'
  errors.captcha = form.captcha ? '' : '请输入图形验证码'

  if (errors.phone || errors.password || errors.captcha) {
    return
  }

  try {
    submitting.value = true
    const session = await loginCustomerSession({
      account: form.phone,
      password: form.password,
      captchaId: form.captchaId,
      captchaCode: form.captcha,
    })
    authStore.setSession(session.token, {
      id: session.userId,
      phone: form.phone,
      nickname: session.displayName,
      roles: session.roles,
      expiresAt: session.expiresAt,
    })
    showToast('登录成功，正在返回账户')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.push(safeFrontRedirect(redirect))
  } catch {
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(() => refreshCaptcha())
</script>

<style scoped>
.auth-form {
  display: grid;
  gap: 20px;
  margin-top: 36px;
}

.password-field,
.captcha-field {
  position: relative;
}

.password-field .portal-input {
  padding-right: 66px;
}

.password-field button {
  position: absolute;
  top: 50%;
  right: 14px;
  padding: 0;
  color: #4e5866;
  background: transparent;
  border: 0;
  font-size: 12px;
  transform: translateY(-50%);
}

.captcha-field {
  display: grid;
  grid-template-columns: 1fr 132px;
  gap: 10px;
}

.captcha-image {
  display: grid;
  overflow: hidden;
  padding: 0;
  color: #02173e;
  background:
    repeating-linear-gradient(-24deg, transparent 0 7px, rgba(2, 23, 62, 0.07) 7px 8px), #ece9e1;
  border: 1px solid rgba(2, 23, 62, 0.16);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.16em;
  place-items: center;
}

.captcha-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.captcha-image span {
  color: #5b6470;
  font-size: 12px;
  letter-spacing: 0;
}

.auth-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  font-size: 12px;
}

.auth-meta-row a,
.auth-switch a {
  color: #8a4b00;
}

.remember-check {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #5b6470;
}

.remember-check input {
  width: 16px;
  height: 16px;
  accent-color: #02173e;
}

.auth-submit {
  width: 100%;
  min-height: 52px;
  margin-top: 4px;
}

.auth-switch {
  margin: 4px 0 0;
  color: #5b6470;
  font-size: 13px;
  text-align: center;
}

.login-demo-note {
  position: fixed;
  right: 28px;
  bottom: 28px;
  z-index: 20;
  width: min(310px, calc(100vw - 48px));
  padding: 18px 20px 16px;
  color: #241a0a;
  background: #fff7d8;
  border: 1px solid rgba(123, 85, 20, 0.28);
  box-shadow: 0 18px 44px rgba(27, 20, 8, 0.18);
  transform: rotate(-1deg);
}

.login-demo-note::before {
  position: absolute;
  top: -8px;
  left: 50%;
  width: 56px;
  height: 16px;
  background: rgba(245, 213, 117, 0.72);
  content: '';
  transform: translateX(-50%) rotate(1.5deg);
}

.login-demo-note header {
  display: grid;
  gap: 4px;
}

.login-demo-note header span {
  color: #8a4b00;
  font-size: 11px;
  font-weight: 700;
}

.login-demo-note header strong {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 18px;
  font-weight: 600;
}

.login-demo-note dl {
  display: grid;
  gap: 10px;
  margin: 15px 0 0;
}

.login-demo-note dl > div {
  display: grid;
  gap: 4px;
}

.login-demo-note dt {
  color: #6d5425;
  font-size: 12px;
}

.login-demo-note dd {
  margin: 0;
}

.login-demo-note code {
  color: #241a0a;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

@media (max-width: 1100px), (max-height: 820px) {
  .login-demo-note {
    position: static;
    width: min(520px, calc(100% - 40px));
    margin: 24px auto;
    transform: none;
  }
}
</style>
