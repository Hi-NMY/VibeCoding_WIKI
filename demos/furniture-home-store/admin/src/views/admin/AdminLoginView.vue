<template>
  <main class="login-page">
    <section class="login-panel">
      <router-link class="login-brand" to="/admin/login" aria-label="栖居家居管理端">
        <span class="login-brand-mark" aria-hidden="true">
          <Armchair :size="24" :stroke-width="1.7" />
        </span>
        <span>
          <strong>栖居</strong>
          <small>家具运营管理台</small>
        </span>
      </router-link>

      <div class="login-card">
        <p class="login-kicker">FURNITURE OPERATIONS</p>
        <h1>管理员登录</h1>
        <p class="login-intro">使用商城管理员账号进入运营工作台。</p>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="login-form"
          @submit.prevent="submitLogin"
        >
          <el-form-item label="管理员账号" prop="username">
            <el-input
              v-model.trim="form.username"
              size="large"
              autocomplete="username"
              placeholder="请输入管理员账号"
              :prefix-icon="UserRound"
              @keyup.enter="submitLogin"
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              size="large"
              type="password"
              show-password
              autocomplete="current-password"
              placeholder="请输入登录密码"
              :prefix-icon="LockKeyhole"
              @keyup.enter="submitLogin"
            />
          </el-form-item>

          <el-form-item label="图形验证码" prop="captcha">
            <div class="captcha-row">
              <el-input
                v-model.trim="form.captcha"
                size="large"
                maxlength="4"
                autocomplete="off"
                placeholder="请输入验证码"
                :prefix-icon="ShieldCheck"
                @keyup.enter="submitLogin"
              />
              <button
                class="captcha-image"
                type="button"
                aria-label="刷新图形验证码"
                :disabled="captchaLoading"
                :data-captcha-id="captcha.id"
                @click="refreshCaptcha"
              >
                <img v-if="captcha.image" :src="captcha.image" alt="图形验证码" />
                <span v-else>{{ captchaLoading ? '加载中' : '点击加载' }}</span>
                <RefreshCw :size="14" />
              </button>
            </div>
          </el-form-item>

          <p v-if="formError" class="login-error" role="alert">{{ formError }}</p>

          <el-button
            native-type="submit"
            type="primary"
            size="large"
            class="login-button"
            :loading="submitting"
          >
            登录管理端
          </el-button>
        </el-form>

        <p class="login-footnote">仅限授权商城管理员使用</p>
      </div>
    </section>

    <aside class="login-visual" aria-label="栖居家居运营理念">
      <div class="visual-lines" aria-hidden="true"></div>
      <div class="visual-copy">
        <span class="visual-mark" aria-hidden="true">
          <Armchair :size="52" :stroke-width="1.2" />
        </span>
        <p class="visual-eyebrow">QIJU · HOME OPERATIONS</p>
        <h2>让每件家具，<br />顺畅抵达生活。</h2>
        <p>
          从空间选品到配送安装，再到售后闭环，把复杂的经营动作组织成清晰、稳定的日常。
        </p>
      </div>

      <div class="visual-metrics">
        <div>
          <Boxes :size="19" />
          <span><strong>商品</strong><small>内容与库存</small></span>
        </div>
        <div>
          <Truck :size="19" />
          <span><strong>履约</strong><small>配送与安装</small></span>
        </div>
        <div>
          <RotateCcw :size="19" />
          <span><strong>售后</strong><small>退货与维修</small></span>
        </div>
      </div>
    </aside>

    <div class="login-demo-card" aria-label="本地管理员演示账号">
      <p>LOCAL ADMIN</p>
      <strong>本地管理员账号</strong>
      <dl>
        <div>
          <dt><UserRound :size="15" :stroke-width="1.5" /> 账号</dt>
          <dd>admin</dd>
        </div>
        <div>
          <dt><KeyRound :size="15" :stroke-width="1.5" /> 密码</dt>
          <dd>Admin123456</dd>
        </div>
      </dl>
    </div>
  </main>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminLogin, getAdminCaptcha } from '@/api/auth/session'
import { useAdminAuthStore } from '@/store/modules/auth'
import {
  Armchair,
  Boxes,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Truck,
  UserRound,
} from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const auth = useAdminAuthStore()
const formRef = ref()
const submitting = ref(false)
const captchaLoading = ref(false)
const captcha = reactive({
  id: '',
  image: '',
})
const formError = ref('')
const form = reactive({
  username: '',
  password: '',
  captcha: '',
})

const rules = {
  username: [{ required: true, message: '请输入管理员账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入登录密码', trigger: 'blur' }],
  captcha: [
    { required: true, message: '请输入图形验证码', trigger: 'blur' },
  ],
}

async function refreshCaptcha() {
  if (captchaLoading.value) return
  captchaLoading.value = true
  try {
    const result = await getAdminCaptcha()
    captcha.id = result.captchaId
    captcha.image = result.image
    form.captcha = ''
    formRef.value?.clearValidate('captcha')
  } catch (error) {
    formError.value = error?.message || '验证码加载失败，请稍后重试'
  } finally {
    captchaLoading.value = false
  }
}

function resolveRedirect() {
  const value = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  let redirect = value
  try {
    redirect = decodeURIComponent(value)
  } catch {
    redirect = ''
  }
  if (!redirect.startsWith('/admin') || redirect.startsWith('//')) {
    return '/admin/dashboard'
  }
  return redirect
}

async function submitLogin() {
  if (submitting.value) {
    return
  }

  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  submitting.value = true
  formError.value = ''
  try {
    const result = await adminLogin({
      username: form.username.trim(),
      password: form.password,
      captchaId: captcha.id,
      captchaCode: form.captcha.trim(),
    })
    auth.applySession(result)
    ElMessage.success('登录成功')
    await router.replace(resolveRedirect())
  } catch (error) {
    formError.value = error?.message || '登录失败，请稍后重试'
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(refreshCaptcha)
</script>

<style scoped>
.login-page {
  display: grid;
  grid-template-columns: minmax(540px, 62%) minmax(420px, 38%);
  min-height: 100vh;
  background: #f4f0ec;
}

.login-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 34px clamp(48px, 7vw, 112px) 40px;
  background: #fbf8f4;
}

.login-brand {
  display: inline-flex;
  align-items: center;
  gap: 13px;
  width: fit-content;
  color: #2d2318;
}

.login-brand-mark {
  display: inline-grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 10px;
  color: #fbf8f4;
  background: #7a563d;
}

.login-brand > span:last-child {
  display: grid;
  gap: 1px;
}

.login-brand strong {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.login-brand small {
  color: #796e63;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.login-card {
  width: min(100%, 520px);
  margin: auto;
  padding-block: 48px;
}

.login-kicker {
  margin-bottom: 10px;
  color: #75695e;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
}

h1 {
  color: #2d2318;
  font-size: clamp(32px, 3vw, 42px);
  font-weight: 680;
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.login-intro {
  margin-top: 12px;
  color: #7a6e63;
  font-size: 14px;
}

.login-form {
  margin-top: 34px;
}

.captcha-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 132px;
  gap: 10px;
  width: 100%;
}

.captcha-image {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  height: 40px;
  padding: 0 13px;
  overflow: hidden;
  border: 1px solid #d8cec4;
  border-radius: 8px;
  color: #5d4b3c;
  background-color: #f0ebe6;
  background-image: repeating-linear-gradient(
    128deg,
    transparent 0,
    transparent 8px,
    rgba(122, 86, 61, 0.08) 8px,
    rgba(122, 86, 61, 0.08) 9px
  );
  cursor: pointer;
}

.captcha-image:disabled {
  cursor: wait;
  opacity: 0.72;
}

.captcha-image img {
  width: 82px;
  height: 30px;
  object-fit: cover;
}

.captcha-image span {
  color: #796e63;
  font-size: 11px;
}

.login-error {
  margin: -2px 0 10px;
  color: #9c3936;
  font-size: 12px;
  line-height: 1.6;
}

.login-button {
  width: 100%;
  margin-top: 8px;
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
  color: #2d2318;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 11px;
}

.login-footnote {
  margin-top: 20px;
  color: #74695f;
  font-size: 12px;
  text-align: center;
}

.login-visual {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  min-height: 100vh;
  padding: clamp(44px, 5vw, 72px);
  overflow: hidden;
  color: #fbf8f4;
  background: #2d2318;
}

.visual-lines {
  position: absolute;
  inset: 0;
  opacity: 0.16;
  background-image:
    linear-gradient(rgba(251, 248, 244, 0.24) 1px, transparent 1px),
    linear-gradient(90deg, rgba(251, 248, 244, 0.24) 1px, transparent 1px);
  background-size: 56px 56px;
  mask-image: linear-gradient(to bottom, black, transparent 88%);
}

.visual-copy,
.visual-metrics {
  position: relative;
  z-index: 1;
}

.visual-mark {
  display: inline-grid;
  place-items: center;
  width: 94px;
  height: 94px;
  margin-bottom: clamp(42px, 10vh, 104px);
  border: 1px solid rgba(251, 248, 244, 0.24);
  border-radius: 50%;
  color: #e4d8cd;
}

.visual-eyebrow {
  margin-bottom: 14px;
  color: #b8aa9d;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
}

.visual-copy h2 {
  max-width: 620px;
  font-size: clamp(38px, 3.8vw, 54px);
  font-weight: 600;
  letter-spacing: -0.035em;
  line-height: 1.2;
}

.visual-copy > p:last-child {
  max-width: 560px;
  margin-top: 24px;
  color: #c9bdb2;
  font-size: 14px;
  line-height: 1.9;
}

.visual-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid rgba(251, 248, 244, 0.14);
  padding-top: 24px;
}

.visual-metrics > div {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  color: #d6c9bd;
}

.visual-metrics span {
  display: grid;
  gap: 2px;
}

.visual-metrics strong {
  color: #fbf8f4;
  font-size: 13px;
  font-weight: 650;
}

.visual-metrics small {
  color: #9e9185;
  font-size: 11px;
}

@media (max-width: 980px) {
  .login-page {
    grid-template-columns: 1fr;
  }

  .login-panel {
    min-height: 100vh;
    padding-inline: clamp(24px, 8vw, 72px);
  }

  .login-visual {
    display: none;
  }
}

@media (max-width: 560px) {
  .login-panel {
    padding: 24px 20px 32px;
  }

  .login-card {
    padding-block: 32px;
  }

  h1 {
    font-size: 32px;
  }

  .captcha-row {
    grid-template-columns: minmax(0, 1fr) 116px;
  }

  .login-demo-card {
    position: static;
    width: auto;
    margin: 0 20px 20px;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  * {
    scroll-behavior: auto;
  }
}
</style>
