<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ArrowRight, KeyRound, RefreshCw, UserRound } from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import { consumerLogin, getConsumerCaptcha } from '@/api/auth/session'
import AuthFrame from '@/components/auth/AuthFrame.vue'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/store/modules/commerce'

const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const { showToast } = useToast()

const form = reactive({
  account: '',
  password: '',
  captcha: '',
})
const errors = reactive({})
const captcha = reactive({
  id: '',
  image: '',
})
const formError = ref('')
const captchaLoading = ref(false)
const submitting = ref(false)

async function refreshCaptcha() {
  if (captchaLoading.value) return
  captchaLoading.value = true
  try {
    const result = await getConsumerCaptcha()
    captcha.id = result.captchaId
    captcha.image = result.image
    form.captcha = ''
    delete errors.captcha
  } catch (error) {
    formError.value = error?.message || '验证码加载失败，请稍后重试'
  } finally {
    captchaLoading.value = false
  }
}

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key])
  formError.value = ''
  if (!form.account.trim()) errors.account = '请输入用户名或手机号'
  if (!form.password) errors.password = '请输入密码'
  if (!form.captcha.trim()) {
    errors.captcha = '请输入图形验证码'
  }
  return Object.keys(errors).length === 0
}

async function submit() {
  if (!validate() || submitting.value) return
  submitting.value = true
  try {
    const result = await consumerLogin({
      account: form.account.trim(),
      password: form.password,
      captchaId: captcha.id,
      captchaCode: form.captcha.trim(),
    })
    commerce.setSession(result)
    showToast('登录成功，欢迎回到栖居')
    const redirect =
      typeof route.query.redirect === 'string' &&
      route.query.redirect.startsWith('/') &&
      !route.query.redirect.startsWith('//')
        ? route.query.redirect
        : '/account'
    await router.push(redirect)
  } catch (error) {
    formError.value = error?.message || '登录失败，请稍后重试'
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(refreshCaptcha)
</script>

<template>
  <AuthFrame
    eyebrow="CONSUMER SIGN IN"
    title="回到你的栖居"
    description="登录后可以保存收藏、查看订单、管理地址与售后记录。"
  >
    <form class="auth-form" novalidate @submit.prevent="submit">
      <div class="form-field" :class="{ 'has-error': errors.account }">
        <label for="login-account">用户名或手机号</label>
        <input
          id="login-account"
          v-model="form.account"
          type="text"
          autocomplete="username"
          placeholder="例如 linjian 或 13800138000"
        />
        <span v-if="errors.account" class="field-error">{{ errors.account }}</span>
      </div>

      <div class="form-field" :class="{ 'has-error': errors.password }">
        <div class="field-label-row">
          <label for="login-password">密码</label>
          <button class="text-button" type="button" @click="showToast('请联系商城客服协助找回密码')">
            忘记密码
          </button>
        </div>
        <input
          id="login-password"
          v-model="form.password"
          type="password"
          autocomplete="current-password"
          placeholder="请输入 8 至 20 位密码"
        />
        <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
      </div>

      <div class="form-field" :class="{ 'has-error': errors.captcha }">
        <label for="login-captcha">图形验证码</label>
        <div class="captcha-row">
          <input
            id="login-captcha"
            v-model="form.captcha"
            type="text"
            inputmode="text"
            autocomplete="off"
            maxlength="4"
            placeholder="输入右侧字符"
          />
          <button
            class="captcha-code"
            type="button"
            aria-label="刷新验证码"
            :disabled="captchaLoading"
            @click="refreshCaptcha"
          >
            <img v-if="captcha.image" :src="captcha.image" alt="图形验证码" />
            <span v-else>{{ captchaLoading ? '加载中' : '点击加载' }}</span>
            <RefreshCw :size="15" :stroke-width="1.5" />
          </button>
        </div>
        <span v-if="errors.captcha" class="field-error">{{ errors.captcha }}</span>
      </div>

      <p v-if="formError" class="field-error form-error" role="alert">{{ formError }}</p>

      <button class="storefront-button auth-submit" type="submit" :disabled="submitting">
        {{ submitting ? '正在登录…' : '登录' }}
        <ArrowRight v-if="!submitting" :size="17" :stroke-width="1.5" />
      </button>

      <div class="auth-switch">
        <span>还没有账户？</span>
        <RouterLink to="/register">创建消费者账户</RouterLink>
      </div>
    </form>
  </AuthFrame>

  <div class="login-demo-card" aria-label="本地演示账号">
    <p>LOCAL DEMO</p>
    <strong>本地演示账号</strong>
    <dl>
      <div>
        <dt><UserRound :size="15" :stroke-width="1.5" /> 账号</dt>
        <dd>linzhixia</dd>
      </div>
      <div>
        <dt><KeyRound :size="15" :stroke-width="1.5" /> 密码</dt>
        <dd>Test123456</dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.auth-form {
  display: grid;
  gap: 20px;
  margin-top: 34px;
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.captcha-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 132px;
  gap: 10px;
}

.captcha-code {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  color: var(--store-ink);
  background:
    repeating-linear-gradient(-16deg, transparent 0 7px, rgb(122 86 61 / 7%) 7px 8px),
    var(--store-sand);
  border: 1px solid var(--store-line);
  font: inherit;
  cursor: pointer;
}

.captcha-code span {
  color: var(--store-ink-soft);
  font-size: 11px;
}

.captcha-code img {
  width: 82px;
  height: 30px;
  object-fit: cover;
}

.captcha-code:disabled {
  cursor: wait;
  opacity: 0.7;
}

.form-error {
  margin: -4px 0 0;
}

.auth-submit {
  width: 100%;
  margin-top: 6px;
}

.auth-submit:disabled {
  cursor: wait;
  opacity: 0.68;
}

.auth-switch {
  display: flex;
  gap: 8px;
  justify-content: center;
  color: var(--store-ink-soft);
  font-size: 12px;
}

.auth-switch a {
  color: var(--store-ink);
  text-underline-offset: 4px;
}

.login-demo-card {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 20;
  width: 252px;
  padding: 18px 20px 17px;
  color: #2d2318;
  background: #fbf8f4;
  border: 1px solid #d8cbbf;
  box-shadow: 0 12px 30px rgb(45 35 24 / 12%);
  transform: rotate(-0.7deg);
}

.login-demo-card > p {
  margin: 0;
  color: #846100;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.login-demo-card > strong {
  display: block;
  margin-top: 7px;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 19px;
  font-weight: 600;
}

.login-demo-card dl {
  display: grid;
  gap: 9px;
  margin: 15px 0 0;
}

.login-demo-card dl > div {
  display: grid;
  grid-template-columns: 70px minmax(0, 1fr);
  gap: 8px;
  align-items: center;
}

.login-demo-card dt {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  color: #6e6258;
  font-size: 10px;
}

.login-demo-card dd {
  margin: 0;
  overflow: hidden;
  color: #2d2318;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 760px) {
  .login-demo-card {
    position: static;
    width: auto;
    margin: 0 20px 20px;
    transform: none;
  }

  .captcha-row {
    grid-template-columns: minmax(0, 1fr) 116px;
  }
}
</style>
