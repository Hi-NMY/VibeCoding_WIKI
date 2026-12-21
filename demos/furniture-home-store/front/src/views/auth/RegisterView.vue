<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ArrowRight, RefreshCw } from '@lucide/vue'
import { useRouter } from 'vue-router'
import { consumerRegister, getConsumerCaptcha } from '@/api/auth/session'
import AuthFrame from '@/components/auth/AuthFrame.vue'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/store/modules/commerce'

const router = useRouter()
const commerce = useCommerceStore()
const { showToast } = useToast()

const form = reactive({
  username: '',
  nickname: '',
  mobile: '',
  password: '',
  confirmPassword: '',
  captcha: '',
  agreement: false,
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
  if (!/^[A-Za-z][A-Za-z0-9_]{3,19}$/.test(form.username)) {
    errors.username = '用户名需以英文字母开头，长度 4 至 20 位'
  }
  if (!/^1[3-9]\d{9}$/.test(form.mobile)) errors.mobile = '请输入正确的中国大陆手机号'
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,20}$/.test(form.password)) {
    errors.password = '密码需为 8 至 20 位，并同时包含字母和数字'
  }
  if (form.confirmPassword !== form.password) errors.confirmPassword = '两次输入的密码不一致'
  if (!form.captcha.trim()) {
    errors.captcha = '请输入图形验证码'
  }
  if (!form.agreement) errors.agreement = '请先阅读并同意账户服务说明'
  return Object.keys(errors).length === 0
}

async function submit() {
  if (!validate() || submitting.value) return
  submitting.value = true
  try {
    const result = await consumerRegister({
      username: form.username.trim(),
      nickname: form.nickname.trim() || null,
      mobile: form.mobile.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword,
      captchaId: captcha.id,
      captchaCode: form.captcha.trim(),
    })
    commerce.setSession(result)
    showToast('账户创建成功，已为你登录')
    await router.push('/account')
  } catch (error) {
    formError.value = error?.message || '注册失败，请稍后重试'
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(refreshCaptcha)
</script>

<template>
  <AuthFrame
    eyebrow="CREATE ACCOUNT"
    title="建立你的栖居账户"
    description="保存喜欢的家具、管理收货地址，并在购买后查看配送、评价与售后进度。"
  >
    <form class="register-form" novalidate @submit.prevent="submit">
      <div class="field-grid">
        <div class="form-field" :class="{ 'has-error': errors.username }">
          <label for="register-username">用户名</label>
          <input
            id="register-username"
            v-model="form.username"
            type="text"
            autocomplete="username"
            placeholder="字母开头，4 至 20 位"
          />
          <span v-if="errors.username" class="field-error">{{ errors.username }}</span>
        </div>

        <div class="form-field">
          <label for="register-nickname">昵称（可选）</label>
          <input
            id="register-nickname"
            v-model="form.nickname"
            type="text"
            autocomplete="nickname"
            maxlength="20"
            placeholder="用于公开评价展示"
          />
        </div>
      </div>

      <div class="form-field" :class="{ 'has-error': errors.mobile }">
        <label for="register-mobile">手机号</label>
        <input
          id="register-mobile"
          v-model="form.mobile"
          type="tel"
          inputmode="numeric"
          autocomplete="tel"
          maxlength="11"
          placeholder="请输入中国大陆手机号"
        />
        <span v-if="errors.mobile" class="field-error">{{ errors.mobile }}</span>
      </div>

      <div class="field-grid">
        <div class="form-field" :class="{ 'has-error': errors.password }">
          <label for="register-password">密码</label>
          <input
            id="register-password"
            v-model="form.password"
            type="password"
            autocomplete="new-password"
            placeholder="8 至 20 位字母与数字"
          />
          <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
        </div>

        <div class="form-field" :class="{ 'has-error': errors.confirmPassword }">
          <label for="register-confirm">确认密码</label>
          <input
            id="register-confirm"
            v-model="form.confirmPassword"
            type="password"
            autocomplete="new-password"
            placeholder="再次输入密码"
          />
          <span v-if="errors.confirmPassword" class="field-error">
            {{ errors.confirmPassword }}
          </span>
        </div>
      </div>

      <div class="form-field" :class="{ 'has-error': errors.captcha }">
        <label for="register-captcha">图形验证码</label>
        <div class="captcha-row">
          <input
            id="register-captcha"
            v-model="form.captcha"
            type="text"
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

      <label class="inline-check agreement-check">
        <input v-model="form.agreement" type="checkbox" />
        <span>我已阅读并同意账户服务说明与隐私使用说明</span>
      </label>
      <span v-if="errors.agreement" class="field-error">{{ errors.agreement }}</span>
      <p v-if="formError" class="field-error form-error" role="alert">{{ formError }}</p>

      <button class="storefront-button auth-submit" type="submit" :disabled="submitting">
        {{ submitting ? '正在创建…' : '创建账户' }}
        <ArrowRight v-if="!submitting" :size="17" :stroke-width="1.5" />
      </button>

      <div class="auth-switch">
        <span>已有账户？</span>
        <RouterLink to="/login">返回登录</RouterLink>
      </div>
    </form>
  </AuthFrame>
</template>

<style scoped>
.register-form {
  display: grid;
  gap: 18px;
  margin-top: 30px;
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
  margin: -8px 0 0;
}

.agreement-check {
  align-items: flex-start;
  line-height: 1.6;
}

.auth-submit {
  width: 100%;
  margin-top: 4px;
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

@media (max-width: 760px) {
  .captcha-row {
    grid-template-columns: minmax(0, 1fr) 116px;
  }
}
</style>
