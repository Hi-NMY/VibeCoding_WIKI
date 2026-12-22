<template>
  <AuthShell
    eyebrow="NEW MEMBER / 注册"
    title="创建正装账户"
    subtitle="注册后可保存尺码与收藏，并领取新人优惠券。"
  >
    <form class="auth-form" novalidate @submit.prevent="submitRegister">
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
        <span>短信验证码</span>
        <div class="sms-field">
          <input
            v-model.trim="form.smsCode"
            class="portal-input"
            type="text"
            inputmode="numeric"
            maxlength="6"
            autocomplete="one-time-code"
            placeholder="请输入验证码"
          />
          <button type="button" :disabled="countdown > 0" @click="sendSms">
            {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
          </button>
        </div>
        <small v-if="errors.smsCode" class="portal-field-error">{{ errors.smsCode }}</small>
      </label>

      <label class="portal-field">
        <span>设置密码</span>
        <input
          v-model="form.password"
          class="portal-input"
          type="password"
          autocomplete="new-password"
          placeholder="至少 8 位，建议包含字母与数字"
        />
        <small v-if="errors.password" class="portal-field-error">{{ errors.password }}</small>
      </label>

      <label class="portal-field">
        <span>确认密码</span>
        <input
          v-model="form.confirmPassword"
          class="portal-input"
          type="password"
          autocomplete="new-password"
          placeholder="再次输入密码"
        />
        <small v-if="errors.confirmPassword" class="portal-field-error">
          {{ errors.confirmPassword }}
        </small>
      </label>

      <label class="agreement-check">
        <input v-model="form.agreed" type="checkbox" />
        <span>我已阅读并同意账户服务与隐私说明</span>
      </label>
      <small v-if="errors.agreed" class="portal-field-error">{{ errors.agreed }}</small>

      <button
        class="portal-button portal-button-primary auth-submit"
        type="submit"
        :disabled="submitting"
      >
        {{ submitting ? '创建中' : '创建账户' }}
        <ArrowUpRight :size="17" :stroke-width="1.6" />
      </button>

      <p class="auth-switch">
        已有账户？
        <router-link to="/login">返回登录</router-link>
      </p>
    </form>
  </AuthShell>
</template>

<script setup>
import { onBeforeUnmount, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowUpRight } from '@lucide/vue'

import AuthShell from '@/components/auth/AuthShell.vue'
import { useToast } from '@/composables/useToast'
import { registerCustomer, sendCustomerSmsCode } from '@/api/auth/session'
import { useAuthStore } from '@/store/modules/auth'

const router = useRouter()
const authStore = useAuthStore()
const { showToast } = useToast()
const countdown = ref(0)
const submitting = ref(false)
const form = reactive({
  phone: '',
  smsCode: '',
  password: '',
  confirmPassword: '',
  agreed: true,
})
const errors = reactive({
  phone: '',
  smsCode: '',
  password: '',
  confirmPassword: '',
  agreed: '',
})
let timer

document.title = '注册 · 正式男士正装'

async function sendSms() {
  if (!/^1\d{10}$/.test(form.phone)) {
    errors.phone = '请先输入正确的手机号'
    return
  }
  errors.phone = ''
  try {
    const result = await sendCustomerSmsCode(form.phone, 'REGISTER')
    countdown.value = result.cooldownSeconds
    showToast(`本地模拟验证码：${result.mockCode}`)
    timer = window.setInterval(() => {
      countdown.value -= 1
      if (countdown.value <= 0) {
        window.clearInterval(timer)
      }
    }, 1000)
  } catch {
    countdown.value = 0
  }
}

async function submitRegister() {
  errors.phone = /^1\d{10}$/.test(form.phone) ? '' : '请输入正确的 11 位手机号'
  errors.smsCode = form.smsCode ? '' : '请输入短信验证码'
  errors.password = form.password.length >= 8 ? '' : '密码至少需要 8 位'
  errors.confirmPassword =
    form.confirmPassword === form.password && form.confirmPassword ? '' : '两次输入的密码不一致'
  errors.agreed = form.agreed ? '' : '请先同意账户服务与隐私说明'

  if (Object.values(errors).some(Boolean)) {
    return
  }

  try {
    submitting.value = true
    const session = await registerCustomer({
      phone: form.phone,
      smsCode: form.smsCode,
      password: form.password,
    })
    authStore.setSession(session.token, {
      id: session.userId,
      phone: form.phone,
      nickname: session.displayName,
      roles: session.roles,
      expiresAt: session.expiresAt,
    })
    showToast('注册成功，新人券已发放至会员礼遇')
    await router.push('/account/profile')
  } catch {
    return
  } finally {
    submitting.value = false
  }
}

onBeforeUnmount(() => window.clearInterval(timer))
</script>

<style scoped>
.auth-form {
  display: grid;
  gap: 18px;
  margin-top: 32px;
}

.sms-field {
  display: grid;
  grid-template-columns: 1fr 136px;
  gap: 10px;
}

.sms-field button {
  color: #02173e;
  background: #ece9e1;
  border: 1px solid rgba(2, 23, 62, 0.16);
  font-size: 12px;
}

.sms-field button:disabled {
  color: #5b6470;
  cursor: not-allowed;
}

.agreement-check {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  color: #5b6470;
  font-size: 12px;
  line-height: 1.6;
}

.agreement-check input {
  width: 16px;
  height: 16px;
  margin-top: 2px;
  accent-color: #02173e;
}

.auth-submit {
  width: 100%;
  min-height: 52px;
}

.auth-switch {
  margin: 4px 0 0;
  color: #5b6470;
  font-size: 13px;
  text-align: center;
}

.auth-switch a {
  color: #8a4b00;
}
</style>
