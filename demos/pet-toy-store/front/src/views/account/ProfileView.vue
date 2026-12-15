<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Camera, CheckCircle2, LockKeyhole, ShieldCheck, Sparkles } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import AuthField from '@/components/auth/AuthField.vue'
import { showToast } from '@/composables/useToast'
import { changeUserPassword } from '@/api/auth/session'
import { useAccountStore } from '@/store/modules/account'
import { useAuthStore } from '@/store/modules/auth'
import { uploadProfileImage } from '@/api/files'

const router = useRouter()
const accountStore = useAccountStore()
const authStore = useAuthStore()
const profileSaving = ref(false)
const avatarUploading = ref(false)
const passwordSaving = ref(false)
const profileErrors = reactive({})
const passwordErrors = reactive({})

const profileForm = reactive({
  nickname: '',
  phone: '',
  avatarUrl: '',
  username: '',
})

const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const avatarInitial = computed(
  () => profileForm.nickname.trim().slice(0, 1) || '宠',
)
const profileCompletion = computed(() => {
  let value = 40
  if (profileForm.nickname.trim()) value += 20
  if (profileForm.phone.trim()) value += 20
  if (profileForm.avatarUrl.trim()) value += 20
  return value
})

async function uploadAvatar(event) {
  const file = event.target.files?.[0]
  if (!file || avatarUploading.value) return
  avatarUploading.value = true
  try {
    const result = await uploadProfileImage(file)
    profileForm.avatarUrl = result.url
    showToast('头像已上传，保存资料后生效', 'success')
  } catch (error) {
    profileErrors.avatarUrl = error?.message || '头像上传失败'
  } finally {
    avatarUploading.value = false
    event.target.value = ''
  }
}

async function saveProfile() {
  Object.keys(profileErrors).forEach((key) => delete profileErrors[key])
  if (!profileForm.nickname.trim()) profileErrors.nickname = '请输入昵称'
  if (profileForm.phone && !/^1\d{10}$/.test(profileForm.phone.replace(/\s/g, ''))) {
    profileErrors.phone = '请输入正确的手机号'
  }
  if (Object.keys(profileErrors).length) return
  profileSaving.value = true
  try {
    const profile = await accountStore.saveProfile({
      nickname: profileForm.nickname.trim(),
      phone: profileForm.phone.trim() || null,
      avatarUrl: profileForm.avatarUrl.trim() || null,
    })
    profileForm.nickname = profile.nickname
    profileForm.phone = profile.phone || ''
    profileForm.avatarUrl = profile.avatarUrl || ''
    showToast('个人资料已保存', 'success')
  } catch (error) {
    profileErrors.form = error?.message || '个人资料保存失败'
  } finally {
    profileSaving.value = false
  }
}

async function savePassword() {
  Object.keys(passwordErrors).forEach((key) => delete passwordErrors[key])
  if (!passwordForm.currentPassword) passwordErrors.currentPassword = '请输入原密码'
  if (
    passwordForm.newPassword.length < 8 ||
    !/[A-Za-z]/.test(passwordForm.newPassword) ||
    !/\d/.test(passwordForm.newPassword)
  ) {
    passwordErrors.newPassword = '新密码至少 8 位，并同时包含字母和数字'
  }
  if (passwordForm.confirmPassword !== passwordForm.newPassword) {
    passwordErrors.confirmPassword = '两次输入的新密码不一致'
  }
  if (Object.keys(passwordErrors).length) return
  passwordSaving.value = true
  try {
    await changeUserPassword({
      oldPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
      confirmPassword: passwordForm.confirmPassword,
    })
    passwordSaving.value = false
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    showToast('密码已修改，其他设备已退出登录', 'success')
    authStore.clear()
    await router.replace({
      name: 'login',
      query: { redirect: '/account/profile' },
    })
  } catch (error) {
    passwordErrors.form = error?.message || '密码修改失败'
  } finally {
    passwordSaving.value = false
  }
}

onMounted(async () => {
  try {
    const [profile] = await Promise.all([
      accountStore.loadProfile(),
      accountStore.loadPets(),
    ])
    profileForm.nickname = profile.nickname
    profileForm.phone = profile.phone || ''
    profileForm.avatarUrl = profile.avatarUrl || ''
    profileForm.username = profile.username
  } catch (error) {
    profileErrors.form = error?.message || '个人资料加载失败'
  }
})
</script>

<template>
  <AccountShell
    active="profile"
    eyebrow="PROFILE & SECURITY"
    title="个人资料。"
    description="维护昵称、头像和联系手机号，也可以在这里修改登录密码。"
  >
    <section class="profile-banner">
      <div class="avatar-wrap">
        <span v-if="!profileForm.avatarUrl" class="profile-avatar">{{ avatarInitial }}</span>
        <img
          v-else
          class="profile-avatar image-avatar"
          :src="profileForm.avatarUrl"
          alt="当前头像"
        />
        <label class="avatar-upload" aria-label="上传头像">
          <Camera :size="16" aria-hidden="true" />
          <input type="file" accept="image/*" :disabled="avatarUploading" @change="uploadAvatar" />
        </label>
        <small v-if="profileErrors.avatarUrl" class="avatar-error">
          {{ profileErrors.avatarUrl }}
        </small>
      </div>
      <div class="profile-banner-copy">
        <p><Sparkles :size="16" aria-hidden="true" />MEMBER PROFILE</p>
        <h2>{{ profileForm.nickname }}</h2>
        <span>@{{ profileForm.username }} · 已建立 {{ accountStore.pets.length }} 份宠物档案</span>
      </div>
      <div class="profile-completion">
        <span>资料完整度</span>
        <strong>{{ profileCompletion }}%</strong>
        <div><i :style="{ width: `${profileCompletion}%` }"></i></div>
        <small>点击头像右下角即可上传照片</small>
      </div>
    </section>

    <div class="settings-grid">
      <section class="settings-panel">
        <header>
          <div>
            <p>BASIC INFORMATION</p>
            <h2>基础资料</h2>
          </div>
          <CheckCircle2 :size="20" aria-hidden="true" />
        </header>
        <form class="profile-form" novalidate @submit.prevent="saveProfile">
          <AuthField
            v-model="profileForm.nickname"
            label="昵称"
            placeholder="请输入昵称"
            autocomplete="nickname"
            :error="profileErrors.nickname"
          />
          <AuthField
            v-model="profileForm.phone"
            label="联系手机号"
            placeholder="选填，用于售后联系"
            autocomplete="tel"
            :error="profileErrors.phone"
          />
          <label class="readonly-field">
            用户名
            <input :value="profileForm.username" type="text" disabled />
            <small>用户名创建后不可修改</small>
          </label>
          <p v-if="profileErrors.form" class="form-error">{{ profileErrors.form }}</p>
          <button class="save-button" type="submit" :disabled="profileSaving">
            {{ profileSaving ? '保存中…' : '保存资料' }}
          </button>
        </form>
      </section>

      <section class="settings-panel">
        <header>
          <div>
            <p>PASSWORD & SECURITY</p>
            <h2>修改密码</h2>
          </div>
          <LockKeyhole :size="20" aria-hidden="true" />
        </header>
        <form class="password-form" novalidate @submit.prevent="savePassword">
          <AuthField
            v-model="passwordForm.currentPassword"
            label="当前密码"
            type="password"
            placeholder="请输入当前密码"
            autocomplete="current-password"
            :error="passwordErrors.currentPassword"
          />
          <AuthField
            v-model="passwordForm.newPassword"
            label="新密码"
            type="password"
            placeholder="至少 8 位，包含字母和数字"
            autocomplete="new-password"
            :error="passwordErrors.newPassword"
          />
          <AuthField
            v-model="passwordForm.confirmPassword"
            label="确认新密码"
            type="password"
            placeholder="再次输入新密码"
            autocomplete="new-password"
            :error="passwordErrors.confirmPassword"
          />
          <div class="security-note">
            <ShieldCheck :size="17" aria-hidden="true" />
            <span>修改成功后，其他设备需要重新登录。</span>
          </div>
          <p v-if="passwordErrors.form" class="form-error">{{ passwordErrors.form }}</p>
          <button class="save-button" type="submit" :disabled="passwordSaving">
            {{ passwordSaving ? '修改中…' : '修改密码' }}
          </button>
        </form>
      </section>
    </div>
  </AccountShell>
</template>

<style scoped>
.profile-banner {
  align-items: center;
  background: var(--ink);
  border-radius: 18px;
  color: #fff;
  display: grid;
  gap: 18px;
  grid-template-columns: auto 1fr auto;
  padding: 26px 28px;
}

.avatar-wrap {
  position: relative;
}

.profile-avatar {
  align-items: center;
  background: var(--sun);
  border-radius: 18px;
  color: var(--ink);
  display: flex;
  font-size: 28px;
  font-weight: 900;
  height: 76px;
  justify-content: center;
  object-fit: cover;
  transform: rotate(-3deg);
  width: 76px;
}

.image-avatar {
  object-fit: cover;
}

.avatar-wrap button,
.avatar-upload {
  align-items: center;
  background: #fffdf8;
  border: 0;
  border-radius: 50%;
  bottom: -4px;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 30px;
  justify-content: center;
  position: absolute;
  right: -5px;
  width: 30px;
}

.avatar-upload input {
  display: none;
}

.avatar-error {
  color: #ffb4a5;
  display: block;
  font-size: 11px;
  margin-top: 8px;
  max-width: 90px;
}

.profile-banner-copy p {
  align-items: center;
  color: var(--sun);
  display: flex;
  font-size: 11px;
  font-weight: 900;
  gap: 6px;
  letter-spacing: 1.2px;
  margin: 0;
}

.profile-banner-copy h2 {
  font-size: 29px;
  margin: 7px 0 4px;
}

.profile-banner-copy > span {
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
}

.profile-completion {
  min-width: 180px;
}

.profile-completion > span,
.profile-completion > small {
  color: rgba(255, 255, 255, 0.56);
  display: block;
  font-size: 11px;
}

.profile-completion strong {
  color: var(--sun);
  display: block;
  font-size: 26px;
  margin: 5px 0;
}

.profile-completion div {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 999px;
  height: 4px;
  margin-bottom: 7px;
  overflow: hidden;
}

.profile-completion i {
  background: var(--sun);
  display: block;
  height: 100%;
  width: 86%;
}

.settings-grid {
  display: grid;
  gap: 18px;
  grid-template-columns: 1fr 1fr;
  margin-top: 18px;
}

.settings-panel {
  background: #fffdf8;
  border-radius: 16px;
  padding: 24px;
}

.settings-panel > header {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  padding-bottom: 16px;
}

.settings-panel header p {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1.6px;
  margin: 0 0 5px;
}

.settings-panel h2 {
  font-size: 23px;
  margin: 0;
}

.settings-panel header > svg {
  color: #2f6f67;
}

.profile-form,
.password-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 20px;
}

.readonly-field {
  color: var(--ink);
  font-size: 13px;
  font-weight: 900;
}

.readonly-field input {
  background: #ebe6da;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--muted-ink);
  font: inherit;
  font-size: 16px;
  margin-top: 9px;
  min-height: 52px;
  padding: 0 16px;
  width: 100%;
}

.readonly-field small {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  font-weight: 500;
  margin-top: 6px;
}

.form-error {
  color: #a83725;
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
}

.security-note {
  align-items: flex-start;
  background: rgba(245, 200, 76, 0.16);
  border-radius: 8px;
  color: var(--muted-ink);
  display: flex;
  font-size: 11px;
  gap: 7px;
  line-height: 1.6;
  padding: 10px 11px;
}

.security-note svg {
  color: #765a16;
  flex-shrink: 0;
  margin-top: 1px;
}

.save-button {
  background: var(--ink);
  border: 0;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 900;
  min-height: 46px;
  padding: 0 18px;
}

.save-button:disabled {
  cursor: wait;
  opacity: 0.66;
}

@media (max-width: 1000px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .profile-banner {
    grid-template-columns: auto 1fr;
  }

  .profile-completion {
    grid-column: 1 / -1;
    margin-top: 6px;
  }

  .profile-banner-copy h2 {
    font-size: 25px;
  }

  .settings-panel {
    padding: 20px;
  }
}
</style>
