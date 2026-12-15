<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, EyeOff, LockKeyhole, PawPrint, RefreshCw, UserRound } from '@lucide/vue'
import { getAdminCaptcha } from '@/api/auth/session'
import { useAdminAuthStore } from '@/store/modules/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAdminAuthStore()
const formRef = ref()
const submitting = ref(false)
const passwordVisible = ref(false)
const captchaLoading = ref(false)
const captchaId = ref('')
const captchaImage = ref('')
const serverError = ref('')

const form = reactive({
  username: '',
  password: '',
  captcha: '',
})

const rules = {
  username: [{ required: true, message: '请输入管理员用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入登录密码', trigger: 'blur' }],
  captcha: [{ required: true, message: '请输入图形验证码', trigger: 'blur' }],
}

const redirectTarget = computed(() => {
  const target = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  return target.startsWith('/admin/') && !target.startsWith('/admin/login')
    ? target
    : '/admin/workbench'
})

async function refreshCaptcha() {
  if (captchaLoading.value) return
  captchaLoading.value = true
  try {
    const captcha = await getAdminCaptcha()
    captchaId.value = captcha.captchaId
    captchaImage.value = captcha.imageDataUrl
    form.captcha = ''
    formRef.value?.clearValidate('captcha')
  } catch (error) {
    serverError.value = error?.message || '验证码加载失败'
  } finally {
    captchaLoading.value = false
  }
}

async function submit() {
  if (submitting.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  serverError.value = ''
  try {
    await authStore.login({
      username: form.username.trim(),
      password: form.password,
      captchaId: captchaId.value,
      captchaCode: form.captcha,
    })
    ElMessage.success('登录成功')
    await router.replace(redirectTarget.value)
  } catch (error) {
    serverError.value = error?.message || '登录失败，请稍后重试'
    if (error?.code === 400) formRef.value?.clearValidate('captcha')
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(refreshCaptcha)
</script>

<template>
  <main class="login-page">
    <section class="login-stage" aria-labelledby="admin-login-title">
      <div class="brand-lockup">
        <span class="brand-mark">
          <PawPrint :size="30" stroke-width="2.4" aria-hidden="true" />
        </span>
        <div>
          <strong>毛球研究所</strong>
          <span>管理后台</span>
        </div>
      </div>

      <div class="login-heading">
        <p>ADMIN CONSOLE</p>
        <h1 id="admin-login-title">欢迎回来</h1>
        <span>登录后处理商品、订单和售后服务。</span>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        class="login-form"
        label-position="top"
        @submit.prevent="submit"
      >
        <el-form-item label="管理员用户名" prop="username">
          <el-input v-model="form.username" autocomplete="username" placeholder="请输入用户名">
            <template #prefix>
              <UserRound :size="17" aria-hidden="true" />
            </template>
          </el-input>
        </el-form-item>

        <el-form-item label="登录密码" prop="password">
          <el-input
            v-model="form.password"
            :type="passwordVisible ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="请输入登录密码"
          >
            <template #prefix>
              <LockKeyhole :size="17" aria-hidden="true" />
            </template>
            <template #suffix>
              <button
                class="password-toggle"
                type="button"
                :aria-label="passwordVisible ? '隐藏密码' : '显示密码'"
                @click="passwordVisible = !passwordVisible"
              >
                <EyeOff v-if="passwordVisible" :size="17" aria-hidden="true" />
                <Eye v-else :size="17" aria-hidden="true" />
              </button>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item label="图形验证码" prop="captcha" class="captcha-field">
          <div class="captcha-row">
            <el-input
              v-model="form.captcha"
              maxlength="4"
              placeholder="输入右侧字符"
              @keyup.enter="submit"
            />
            <button
              class="captcha-code"
              type="button"
              aria-label="刷新验证码"
              :disabled="captchaLoading"
              @click="refreshCaptcha"
            >
              <img v-if="captchaImage" :src="captchaImage" alt="图形验证码" />
              <span v-else>{{ captchaLoading ? '加载中' : '点击刷新' }}</span>
              <RefreshCw :size="14" aria-hidden="true" />
            </button>
          </div>
        </el-form-item>

        <p v-if="serverError" class="server-error" role="alert">{{ serverError }}</p>

        <el-button class="login-button" type="primary" native-type="submit" :loading="submitting">
          登录管理后台
        </el-button>
      </el-form>

      <p class="login-note">请使用已授权的管理员账号访问经营数据。</p>
    </section>
    <aside class="admin-demo-note" aria-label="管理员体验账号信息">
      <strong>体验账号</strong>
      <span>账号：admin</span>
      <span>密码：Admin123456</span>
    </aside>
  </main>
</template>

<style scoped>
.login-page {
  align-items: center;
  background:
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    #263238;
  background-size: 44px 44px;
  color: #ffffff;
  display: flex;
  justify-content: center;
  min-height: 100vh;
  padding: 36px 24px;
}

.login-stage {
  max-width: 430px;
  width: 100%;
}

.brand-lockup {
  align-items: center;
  display: flex;
  gap: 13px;
  justify-content: center;
  margin-bottom: 58px;
}

.brand-mark {
  align-items: center;
  background: var(--el-color-primary);
  border-radius: 15px;
  color: #263238;
  display: flex;
  height: 52px;
  justify-content: center;
  transform: rotate(-4deg);
  width: 52px;
}

.brand-lockup div {
  display: flex;
  flex-direction: column;
}

.brand-lockup strong {
  font-size: 21px;
  line-height: 1.15;
}

.brand-lockup div span {
  color: #b8c4c9;
  font-size: 12px;
  margin-top: 3px;
}

.login-heading {
  margin-bottom: 30px;
  text-align: center;
}

.login-heading p {
  color: var(--el-color-primary-light-3);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2px;
  margin: 0 0 10px;
}

.login-heading h1 {
  font-size: 34px;
  line-height: 1.2;
  margin: 0;
}

.login-heading span {
  color: #b8c4c9;
  display: block;
  font-size: 13px;
  margin-top: 10px;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 22px;
}

.login-form :deep(.el-form-item__label) {
  color: #d7e0e3;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  margin-bottom: 8px;
  padding: 0;
}

.login-form :deep(.el-input__wrapper) {
  background: rgba(255, 255, 255, 0.07);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  min-height: 50px;
}

.login-form :deep(.el-input__wrapper:hover) {
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28);
}

.login-form :deep(.el-input__wrapper.is-focus) {
  box-shadow: inset 0 0 0 1px var(--el-color-primary);
}

.login-form :deep(.el-input__inner) {
  color: #ffffff;
}

.login-form :deep(.el-input__inner::placeholder) {
  color: #8fa0a7;
}

.login-form :deep(.el-input__prefix) {
  color: #aebbc0;
}

.password-toggle {
  align-items: center;
  background: transparent;
  border: 0;
  color: #aebbc0;
  cursor: pointer;
  display: flex;
  height: 28px;
  justify-content: center;
  padding: 0 2px;
  width: 28px;
}

.captcha-row {
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr) 120px;
  width: 100%;
}

.captcha-code {
  align-items: center;
  background: #31474f;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  color: #ffffff;
  cursor: pointer;
  display: flex;
  font-size: 18px;
  font-weight: 700;
  gap: 8px;
  justify-content: center;
  letter-spacing: 3px;
  min-height: 50px;
  padding: 0 10px;
}

.captcha-code:disabled {
  cursor: wait;
  opacity: 0.72;
}

.captcha-code img {
  height: 34px;
  object-fit: contain;
  width: 82px;
}

.captcha-code svg {
  color: #9aabb1;
}

.server-error {
  background: rgba(255, 107, 86, 0.12);
  border: 1px solid rgba(255, 107, 86, 0.28);
  border-radius: 8px;
  color: #ffb4a5;
  font-size: 12px;
  line-height: 1.55;
  margin: -4px 0 14px;
  padding: 9px 11px;
}

.login-button {
  --el-button-hover-text-color: #263238;
  --el-button-text-color: #263238;
  font-weight: 700;
  height: 50px;
  margin-top: 4px;
  width: 100%;
}

.login-note {
  color: #8fa0a7;
  font-size: 11px;
  margin-top: 22px;
  text-align: center;
}

.admin-demo-note {
  background: #ffe0a3;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 6px;
  bottom: 24px;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.28);
  color: #263238;
  display: flex;
  flex-direction: column;
  font-size: 12px;
  gap: 5px;
  line-height: 1.45;
  padding: 15px 18px;
  position: fixed;
  right: 24px;
  transform: rotate(1.5deg);
  width: 230px;
  z-index: 20;
}

.admin-demo-note strong {
  font-size: 14px;
  margin-bottom: 3px;
}
</style>
