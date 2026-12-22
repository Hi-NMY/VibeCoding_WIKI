<template>
  <AuthShell
    eyebrow="ACCOUNT RECOVERY / 找回密码"
    title="重新设置登录密码"
    subtitle="验证注册手机号后设置新密码，完成后需要重新登录。"
  >
    <form class="auth-form" novalidate @submit.prevent="resetPassword">
      <label class="portal-field">
        <span>注册手机号</span>
        <input
          v-model.trim="form.phone"
          class="portal-input"
          type="tel"
          inputmode="numeric"
          maxlength="11"
          placeholder="请输入注册手机号"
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
            placeholder="请输入验证码"
          />
          <button type="button" :disabled="countdown > 0" @click="sendSms">
            {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
          </button>
        </div>
        <small v-if="errors.smsCode" class="portal-field-error">{{ errors.smsCode }}</small>
      </label>

      <label class="portal-field">
        <span>新密码</span>
        <input
          v-model="form.password"
          class="portal-input"
          type="password"
          placeholder="至少 8 位"
        />
        <small v-if="errors.password" class="portal-field-error">{{ errors.password }}</small>
      </label>

      <label class="portal-field">
        <span>确认新密码</span>
        <input
          v-model="form.confirmPassword"
          class="portal-input"
          type="password"
          placeholder="再次输入新密码"
        />
        <small v-if="errors.confirmPassword" class="portal-field-error">
          {{ errors.confirmPassword }}
        </small>
      </label>

      <button
        class="portal-button portal-button-primary auth-submit"
        type="submit"
        :disabled="submitting"
      >
        {{ submitting ? '提交中' : '重置密码' }}
        <ArrowUpRight :size="17" :stroke-width="1.6" />
      </button>

      <p class="auth-switch">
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
import { resetCustomerPassword, sendCustomerSmsCode } from '@/api/auth/session'

const router = useRouter()
const { showToast } = useToast()
const countdown = ref(0)
const submitting = ref(false)
const form = reactive({
  phone: '',
  smsCode: '',
  password: '',
  confirmPassword: '',
})
const errors = reactive({
  phone: '',
  smsCode: '',
  password: '',
  confirmPassword: '',
})
let timer

document.title = '找回密码 · 正式男士正装'

async function sendSms() {
  if (!/^1\d{10}$/.test(form.phone)) {
    errors.phone = '请先输入正确的手机号'
    return
  }
  errors.phone = ''
  try {
    const result = await sendCustomerSmsCode(form.phone, 'RESET')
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

async function resetPassword() {
  errors.phone = /^1\d{10}$/.test(form.phone) ? '' : '请输入正确的 11 位手机号'
  errors.smsCode = form.smsCode ? '' : '请输入短信验证码'
  errors.password = form.password.length >= 8 ? '' : '密码至少需要 8 位'
  errors.confirmPassword =
    form.confirmPassword === form.password && form.confirmPassword ? '' : '两次输入的密码不一致'

  if (Object.values(errors).some(Boolean)) {
    return
  }

  try {
    submitting.value = true
    await resetCustomerPassword({
      phone: form.phone,
      smsCode: form.smsCode,
      password: form.password,
    })
    showToast('密码已重置，请使用新密码重新登录')
    await router.push('/login')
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
  gap: 20px;
  margin-top: 36px;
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
