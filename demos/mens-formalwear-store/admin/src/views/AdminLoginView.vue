<template>
  <main class="admin-login-page">
    <section class="login-visual">
      <div class="visual-grid">
        <span class="cube cube-a"></span>
        <span class="cube cube-b"></span>
        <span class="cube cube-c"></span>
        <span class="cube cube-d"></span>
        <span class="signal signal-a"></span>
        <span class="signal signal-b"></span>
      </div>
      <div class="visual-copy">
        <p>FORMAL WEAR / OPERATIONS</p>
        <h1>稳定运营，<br />从清晰的数据开始。</h1>
        <span>商品 · 订单 · 售后 · 内容</span>
      </div>
    </section>

    <section class="login-form-panel">
      <div class="login-card">
        <div class="login-card-head">
          <router-link to="/login" class="admin-login-brand">
            <span>正</span>
            <div><strong>正式</strong><small>运营管理</small></div>
          </router-link>
          <span>内部管理系统</span>
        </div>
        <div class="login-copy">
          <p>ADMIN ACCESS</p>
          <h2>登录管理端</h2>
          <span>使用管理员账号、密码和图形验证码登录。</span>
        </div>
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="submit"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model.trim="form.username" size="large" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              size="large"
              type="password"
              show-password
              placeholder="请输入密码"
            />
          </el-form-item>
          <el-form-item label="图形验证码" prop="captcha">
            <div class="captcha-row">
              <el-input v-model.trim="form.captcha" size="large" placeholder="请输入验证码" />
              <button type="button" class="captcha-box" @click="refreshCaptcha">
                <img v-if="captchaImage" :src="captchaImage" alt="图形验证码" />
                <span v-else>加载中</span>
              </button>
            </div>
          </el-form-item>
          <div class="login-options">
            <el-checkbox v-model="remember">记住用户名</el-checkbox>
            <span>忘记密码请联系超级管理员</span>
          </div>
          <el-button
            type="primary"
            size="large"
            native-type="submit"
            class="login-submit"
            :loading="submitting"
            >登录</el-button
          >
        </el-form>
      </div>
      <footer>
        <span>FORMAL WEAR / ADMIN 2026</span>
        <span>本地演示环境</span>
      </footer>
    </section>

    <aside class="admin-demo-note" aria-label="管理端演示登录账号">
      <header>
        <span>DEMO ACCESS</span>
        <strong>后台登录账号</strong>
      </header>
      <dl>
        <div>
          <dt>超级管理员</dt>
          <dd><code>admin / Admin12345</code></dd>
        </div>
        <div>
          <dt>商品运营</dt>
          <dd><code>product_ops / Product12345</code></dd>
        </div>
      </dl>
    </aside>
  </main>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAdminCaptcha, loginAdminSession } from '@/api/auth/session'
import { useAdminAuthStore } from '@/store/modules/auth'
import { safeAdminRedirect } from '@/services/auth-session'

const route = useRoute()
const router = useRouter()
const authStore = useAdminAuthStore()
const formRef = ref()
const remember = ref(true)
const captchaImage = ref('')
const submitting = ref(false)
const form = reactive({ username: 'admin', password: '', captchaId: '', captcha: '' })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, min: 8, message: '密码至少 8 位', trigger: 'blur' }],
  captcha: [{ required: true, message: '请输入图形验证码', trigger: 'blur' }],
}

document.title = '登录 · 正式男士正装运营管理'

async function refreshCaptcha(notify = false) {
  captchaImage.value = ''
  form.captcha = ''
  try {
    const captcha = await getAdminCaptcha()
    form.captchaId = captcha.captchaId
    captchaImage.value = captcha.imageBase64
    if (notify) {
      ElMessage.success('图形验证码已刷新')
    }
  } catch {
    ElMessage.error('图形验证码加载失败，请稍后重试')
  }
}

async function submit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  try {
    submitting.value = true
    const session = await loginAdminSession({
      account: form.username,
      password: form.password,
      captchaId: form.captchaId,
      captchaCode: form.captcha,
    })
    authStore.setSession(session.token, {
      userId: session.userId,
      username: form.username,
      displayName: session.displayName,
      roles: session.roles,
      pages: session.pages,
      expiresAt: session.expiresAt,
    })
    ElMessage.success('登录成功')
    const redirect =
      typeof route.query.redirect === 'string' ? route.query.redirect : '/workbench'
    await router.push(safeAdminRedirect(redirect))
  } catch {
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(() => refreshCaptcha())
</script>

<style scoped>
.admin-login-page {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(480px, 0.92fr);
  min-height: 100vh;
  color: #1f2937;
  background: #eef5ff;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.admin-login-page * {
  box-sizing: border-box;
}

.login-visual {
  position: relative;
  overflow: hidden;
  color: #fff;
  background: #02173e;
}

.visual-grid {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.08) 1px, transparent 1px);
  background-size: 54px 54px;
}

.cube {
  position: absolute;
  display: block;
  width: 150px;
  height: 150px;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.3);
  transform: rotate(30deg) skew(-8deg);
  backdrop-filter: blur(8px);
}

.cube-a {
  top: 28%;
  left: 20%;
}
.cube-b {
  top: 42%;
  left: 35%;
  width: 210px;
  height: 190px;
  background: rgba(255, 255, 255, 0.12);
}
.cube-c {
  top: 30%;
  left: 52%;
  width: 120px;
  height: 180px;
}
.cube-d {
  top: 52%;
  left: 55%;
  width: 160px;
  height: 130px;
}

.signal {
  position: absolute;
  width: 74px;
  height: 74px;
  border: 2px solid rgba(255, 255, 255, 0.55);
  border-radius: 50%;
  box-shadow: 0 0 0 14px rgba(255, 255, 255, 0.06);
}

.signal::after {
  position: absolute;
  top: 26px;
  left: 26px;
  width: 18px;
  height: 18px;
  content: '';
  background: #fff;
  border-radius: 50%;
}

.signal-a {
  top: 17%;
  left: 44%;
}
.signal-b {
  top: 13%;
  left: 64%;
  transform: scale(0.8);
}

.visual-copy {
  position: absolute;
  right: 56px;
  bottom: 54px;
  left: 56px;
}

.visual-copy p {
  margin: 0;
  color: #dbeafe;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.12em;
}

.visual-copy h1 {
  margin: 20px 0 0;
  font-size: clamp(46px, 4.4vw, 76px);
  font-weight: 650;
  line-height: 1.12;
  letter-spacing: -0.04em;
}

.visual-copy span {
  display: block;
  margin-top: 18px;
  color: #bfdbfe;
  font-size: 13px;
}

.login-form-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 44px clamp(36px, 5vw, 80px) 28px;
}

.login-card {
  width: min(480px, 100%);
  margin: auto;
  padding: 32px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 22px 60px rgba(31, 41, 55, 0.1);
}

.login-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 22px;
  border-bottom: 1px solid #e5e7eb;
}

.admin-login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: inherit;
  text-decoration: none;
}

.admin-login-brand > span {
  display: grid;
  width: 38px;
  height: 38px;
  color: #fff;
  background: #02173e;
  border-radius: 8px;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 20px;
  place-items: center;
}

.admin-login-brand strong,
.admin-login-brand small {
  display: block;
}

.admin-login-brand strong {
  font-size: 16px;
}
.admin-login-brand small {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.login-card-head > span {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.login-copy {
  margin: 28px 0 22px;
}

.login-copy p {
  margin: 0;
  color: #2563eb;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.login-copy h2 {
  margin: 10px 0 0;
  font-size: 32px;
  font-weight: 650;
}

.login-copy span {
  display: block;
  margin-top: 10px;
  color: var(--admin-text-secondary);
  font-size: 13px;
}

.captcha-row {
  display: grid;
  grid-template-columns: 1fr 132px;
  gap: 10px;
  width: 100%;
}

.captcha-box {
  display: grid;
  overflow: hidden;
  padding: 0;
  color: #1f2937;
  background:
    repeating-linear-gradient(-20deg, transparent 0 7px, rgba(37, 99, 235, 0.08) 7px 8px), #eef3fe;
  border: 1px solid #dbe5fc;
  border-radius: 6px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
  place-items: center;
}

.captcha-box img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.captcha-box span {
  color: #64748b;
  font-size: 12px;
}

.login-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.login-options span {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.login-submit {
  width: 100%;
}

.login-form-panel footer {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.admin-demo-note {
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

.admin-demo-note::before {
  position: absolute;
  top: -8px;
  left: 50%;
  width: 56px;
  height: 16px;
  background: rgba(245, 213, 117, 0.72);
  content: '';
  transform: translateX(-50%) rotate(1.5deg);
}

.admin-demo-note header {
  display: grid;
  gap: 4px;
}

.admin-demo-note header span {
  color: #8a4b00;
  font-size: 11px;
  font-weight: 700;
}

.admin-demo-note header strong {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 18px;
  font-weight: 600;
}

.admin-demo-note dl {
  display: grid;
  gap: 10px;
  margin: 15px 0 0;
}

.admin-demo-note dl > div {
  display: grid;
  gap: 4px;
}

.admin-demo-note dt {
  color: #6d5425;
  font-size: 12px;
}

.admin-demo-note dd {
  margin: 0;
}

.admin-demo-note code {
  color: #241a0a;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

@media (max-width: 900px) {
  .admin-login-page {
    grid-template-columns: 1fr;
  }
  .login-visual {
    display: none;
  }
  .login-form-panel {
    min-height: 100vh;
    padding: 24px 20px;
  }
  .login-card {
    padding: 24px 20px;
  }
  .login-form-panel footer {
    flex-direction: column;
    gap: 6px;
  }
}

@media (max-width: 1100px), (max-height: 820px) {
  .admin-demo-note {
    position: static;
    width: min(520px, calc(100% - 40px));
    margin: 24px auto;
    transform: none;
  }
}
</style>
