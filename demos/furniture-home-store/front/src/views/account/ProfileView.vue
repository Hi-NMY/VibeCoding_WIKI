<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Bell, Camera, Heart, LockKeyhole, Package, Save, X } from '@lucide/vue'
import { useRouter } from 'vue-router'
import {
  changeConsumerPassword,
  getConsumerProfile,
  updateConsumerProfile,
} from '@/api/account/profile'
import { listFavoriteProducts } from '@/api/account/preferences'
import { listConsumerOrders } from '@/api/commerce/orders'
import { uploadAvatar } from '@/api/files'
import AccountShell from '@/components/account/AccountShell.vue'
import { useToast } from '@/composables/useToast'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import { useCommerceStore } from '@/store/modules/commerce'

const router = useRouter()
const commerce = useCommerceStore()
const { showToast } = useToast()

const profile = reactive({
  nickname: commerce.user.nickname || '',
  bio: commerce.user.bio || '',
})
const profileErrors = reactive({})
const passwordDialogOpen = ref(false)
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})
const passwordErrors = reactive({})
const saving = ref(false)
const pageError = ref('')
const passwordError = ref('')
const avatarUploading = ref(false)
const avatarError = ref('')
const avatarInput = ref(null)
const statsCounts = reactive({
  orders: 0,
  favorites: 0,
  unread: 0,
})

const stats = computed(() => [
  {
    label: '订单',
    value: statsCounts.orders,
    icon: Package,
    to: '/account/orders',
  },
  {
    label: '收藏',
    value: statsCounts.favorites,
    icon: Heart,
    to: '/account/favorites',
  },
  {
    label: '未读通知',
    value: statsCounts.unread,
    icon: Bell,
    to: '/account/notifications',
  },
])

async function loadProfile() {
  pageError.value = ''
  try {
    const result = await getConsumerProfile()
    commerce.updateUser(result)
    profile.nickname = result.nickname || ''
    profile.bio = result.bio || ''
  } catch (error) {
    pageError.value = error?.message || '个人资料加载失败'
  }
}

async function loadAccountStats() {
  const [orderResult, favoriteResult, unreadResult] = await Promise.allSettled([
    listConsumerOrders({ pageNum: 1, pageSize: 1 }),
    listFavoriteProducts(),
    commerce.loadUnreadCount(),
  ])
  if (orderResult.status === 'fulfilled') {
    statsCounts.orders = Number(orderResult.value?.totalSize || 0)
  }
  if (favoriteResult.status === 'fulfilled') {
    statsCounts.favorites = Array.isArray(favoriteResult.value)
      ? favoriteResult.value.length
      : 0
  }
  if (unreadResult.status === 'fulfilled') {
    statsCounts.unread = Number(unreadResult.value || 0)
  } else {
    statsCounts.unread = Number(commerce.unreadCount || 0)
  }
}

function chooseAvatar() {
  avatarError.value = ''
  avatarInput.value?.click()
}

async function handleAvatarUpload(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || avatarUploading.value) return
  avatarError.value = ''
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    avatarError.value = '头像仅支持 JPG、PNG 和 WebP'
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    avatarError.value = '头像不能超过 2 MB'
    return
  }
  avatarUploading.value = true
  try {
    const uploaded = await uploadAvatar(file)
    const result = await updateConsumerProfile({
      nickname: profile.nickname.trim() || commerce.user.username,
      avatarUrl: uploaded.url,
      bio: profile.bio.trim() || null,
    })
    commerce.updateUser(result)
    showToast('头像已更新')
  } catch (error) {
    avatarError.value = error?.message || '头像上传失败'
  } finally {
    avatarUploading.value = false
  }
}

async function saveProfile() {
  Object.keys(profileErrors).forEach((key) => delete profileErrors[key])
  pageError.value = ''
  if (!profile.nickname.trim()) profileErrors.nickname = '昵称不能为空'
  if (profile.nickname.length > 20) profileErrors.nickname = '昵称不能超过 20 个字符'
  if (profile.bio.length > 200) profileErrors.bio = '个人说明不能超过 200 个字符'
  if (Object.keys(profileErrors).length) return
  saving.value = true
  try {
    const result = await updateConsumerProfile({
      nickname: profile.nickname.trim(),
      avatarUrl: commerce.user.avatarUrl || null,
      bio: profile.bio.trim() || null,
    })
    commerce.updateUser(result)
    showToast('个人资料已保存')
  } catch (error) {
    pageError.value = error?.message || '个人资料保存失败'
  } finally {
    saving.value = false
  }
}

function validatePassword() {
  Object.keys(passwordErrors).forEach((key) => delete passwordErrors[key])
  if (!passwordForm.currentPassword) passwordErrors.currentPassword = '请输入原密码'
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,20}$/.test(passwordForm.newPassword)) {
    passwordErrors.newPassword = '新密码需为 8 至 20 位，并同时包含字母和数字'
  }
  if (passwordForm.confirmPassword !== passwordForm.newPassword) {
    passwordErrors.confirmPassword = '两次输入的新密码不一致'
  }
  return Object.keys(passwordErrors).length === 0
}

async function changePassword() {
  if (!validatePassword() || saving.value) return
  saving.value = true
  passwordError.value = ''
  try {
    await changeConsumerPassword({
      originalPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
      confirmPassword: passwordForm.confirmPassword,
    })
    passwordDialogOpen.value = false
    commerce.logout()
    showToast('密码已修改，请重新登录')
    await router.push('/login')
  } catch (error) {
    passwordError.value = error?.message || '密码修改失败'
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadProfile()
  loadAccountStats()
})
</script>

<template>
  <AccountShell
    active="profile"
    title="个人中心"
    description="设置公开昵称、头像和个人介绍，也可以在这里查看订单、收藏与账户安全。"
  >
    <p v-if="pageError" class="field-error page-alert" role="alert">{{ pageError }}</p>
    <div class="profile-stats">
      <RouterLink v-for="stat in stats" :key="stat.label" :to="stat.to">
        <component :is="stat.icon" :size="19" :stroke-width="1.5" />
        <span>{{ stat.label }}</span>
        <strong>{{ stat.value }}</strong>
      </RouterLink>
    </div>

    <section class="profile-section">
      <div class="profile-section-heading">
        <div>
          <p class="storefront-eyebrow">PUBLIC PROFILE</p>
          <h2>公开资料</h2>
        </div>
        <button class="storefront-button" type="button" :disabled="saving" @click="saveProfile">
          <Save :size="16" :stroke-width="1.5" />
          保存资料
        </button>
      </div>

      <div class="profile-form-layout">
        <div class="profile-avatar">
          <button
            class="profile-avatar-button"
            type="button"
            :disabled="avatarUploading"
            aria-label="更换头像"
            @click="chooseAvatar"
          >
            <img
              v-if="commerce.user.avatarUrl"
              v-image-state
              :src="resolveMediaUrl(commerce.user.avatarUrl)"
              :alt="`${commerce.user.nickname || commerce.user.username}的头像`"
              loading="lazy"
            />
            <span v-else>{{ commerce.user.avatarText }}</span>
            <i aria-hidden="true">
              <Camera :size="17" :stroke-width="1.6" />
            </i>
          </button>
          <input
            ref="avatarInput"
            class="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            @change="handleAvatarUpload"
          />
          <p>{{ avatarUploading ? '正在上传头像…' : '支持 JPG、PNG、WebP，最大 2 MB。' }}</p>
          <p v-if="avatarError" class="field-error">{{ avatarError }}</p>
        </div>

        <form class="form-stack profile-form" novalidate @submit.prevent="saveProfile">
          <div class="field-grid">
            <div class="form-field">
              <label for="profile-username">用户名</label>
              <input id="profile-username" :value="commerce.user.username" type="text" disabled />
              <span class="field-hint">用户名创建后不可修改。</span>
            </div>
            <div class="form-field">
              <label for="profile-mobile">手机号</label>
              <input id="profile-mobile" :value="commerce.user.mobile" type="tel" disabled />
              <span class="field-hint">手机号仅用于账户识别，不在公开评价中展示。</span>
            </div>
          </div>

          <div class="form-field" :class="{ 'has-error': profileErrors.nickname }">
            <label for="profile-nickname">公开昵称</label>
            <input
              id="profile-nickname"
              v-model="profile.nickname"
              type="text"
              maxlength="20"
              placeholder="未设置时公开评价显示“已购用户”"
            />
            <span v-if="profileErrors.nickname" class="field-error">{{ profileErrors.nickname }}</span>
          </div>

          <div class="form-field" :class="{ 'has-error': profileErrors.bio }">
            <label for="profile-bio">个人说明</label>
            <textarea
              id="profile-bio"
              v-model="profile.bio"
              maxlength="200"
              placeholder="简单描述喜欢的空间、材质或生活方式"
            ></textarea>
            <span v-if="profileErrors.bio" class="field-error">{{ profileErrors.bio }}</span>
            <span class="field-hint">{{ profile.bio.length }} / 200</span>
          </div>
        </form>
      </div>
    </section>

    <section class="profile-section profile-security">
      <div>
        <p class="storefront-eyebrow">ACCOUNT SECURITY</p>
        <h2>账户安全</h2>
        <p>修改密码后，当前账户的全部登录状态将失效，并需要重新登录。</p>
      </div>
      <button class="storefront-button storefront-button--ghost" type="button" @click="passwordDialogOpen = true">
        <LockKeyhole :size="16" :stroke-width="1.5" />
        修改密码
      </button>
    </section>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="passwordDialogOpen" class="modal-backdrop" @click.self="passwordDialogOpen = false"></div>
      </Transition>
      <Transition name="dialog">
        <section v-if="passwordDialogOpen" class="dialog" role="dialog" aria-modal="true" aria-labelledby="password-dialog-title">
          <header class="dialog-header">
            <div>
              <h2 id="password-dialog-title">修改密码</h2>
              <p>需要验证原密码。新密码为 8 至 20 位，并同时包含字母和数字。</p>
            </div>
            <button class="icon-button" type="button" aria-label="关闭" @click="passwordDialogOpen = false">
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>
          <form class="form-stack" novalidate @submit.prevent="changePassword">
            <div class="form-field" :class="{ 'has-error': passwordErrors.currentPassword }">
              <label for="current-password">原密码</label>
              <input id="current-password" v-model="passwordForm.currentPassword" type="password" autocomplete="current-password" />
              <span v-if="passwordErrors.currentPassword" class="field-error">{{ passwordErrors.currentPassword }}</span>
            </div>
            <div class="form-field" :class="{ 'has-error': passwordErrors.newPassword }">
              <label for="new-password">新密码</label>
              <input id="new-password" v-model="passwordForm.newPassword" type="password" autocomplete="new-password" />
              <span v-if="passwordErrors.newPassword" class="field-error">{{ passwordErrors.newPassword }}</span>
            </div>
            <div class="form-field" :class="{ 'has-error': passwordErrors.confirmPassword }">
              <label for="confirm-password">确认新密码</label>
              <input id="confirm-password" v-model="passwordForm.confirmPassword" type="password" autocomplete="new-password" />
              <span v-if="passwordErrors.confirmPassword" class="field-error">{{ passwordErrors.confirmPassword }}</span>
            </div>
            <p v-if="passwordError" class="field-error" role="alert">{{ passwordError }}</p>
            <div class="dialog-actions">
              <button class="storefront-button storefront-button--ghost" type="button" @click="passwordDialogOpen = false">取消</button>
              <button class="storefront-button" type="submit" :disabled="saving">
                {{ saving ? '正在修改…' : '确认修改' }}
              </button>
            </div>
          </form>
        </section>
      </Transition>
    </Teleport>
  </AccountShell>
</template>

<style scoped>
.profile-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--store-line);
  border-bottom: 1px solid var(--store-line);
}

.page-alert {
  margin: 0 0 20px;
}

.profile-stats a {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  min-height: 86px;
  padding: 0 20px;
  color: var(--store-ink);
  text-decoration: none;
}

.profile-stats a + a {
  border-left: 1px solid var(--store-line);
}

.profile-stats span {
  color: var(--store-ink-soft);
  font-size: 12px;
}

.profile-stats strong {
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 34px;
  font-weight: 500;
}

.profile-section {
  padding-block: 54px;
  border-bottom: 1px solid var(--store-line);
}

.profile-section-heading {
  display: flex;
  gap: 24px;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 32px;
}

.profile-section h2 {
  margin: 10px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 38px;
  font-weight: 500;
}

.profile-form-layout {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 48px;
}

.profile-avatar-button {
  position: relative;
  display: grid;
  width: 118px;
  height: 118px;
  overflow: hidden;
  padding: 0;
  place-items: center;
  color: var(--store-porcelain);
  background: var(--store-walnut);
  border: 0;
  cursor: pointer;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 48px;
}

.profile-avatar-button:disabled {
  cursor: wait;
  opacity: 0.72;
}

.profile-avatar-button img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-avatar-button i {
  position: absolute;
  right: 0;
  bottom: 0;
  display: grid;
  width: 34px;
  height: 32px;
  place-items: center;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 72%);
  font-style: normal;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  padding: 0;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.profile-avatar p {
  max-width: 220px;
  margin: 16px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
  line-height: 1.7;
}

.profile-form {
  max-width: 760px;
}

.form-field input:disabled {
  color: var(--store-ink-soft);
  background: rgb(45 35 24 / 4%);
  cursor: not-allowed;
}

.profile-security {
  display: flex;
  gap: 40px;
  align-items: center;
  justify-content: space-between;
  border-bottom: 0;
}

.profile-security p:last-child {
  max-width: 620px;
  margin: 14px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.75;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 180ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dialog-enter-active,
.dialog-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
  transform: translate(-50%, -46%);
}

@media (max-width: 900px) {
  .profile-form-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .profile-stats {
    grid-template-columns: 1fr;
  }

  .profile-stats a + a {
    border-top: 1px solid var(--store-line);
    border-left: 0;
  }

  .profile-section {
    padding-block: 42px;
  }

  .profile-section-heading,
  .profile-security {
    align-items: flex-start;
    flex-direction: column;
  }

  .profile-section h2 {
    font-size: 32px;
  }

  .dialog-enter-from,
  .dialog-leave-to {
    transform: translateY(24px);
  }
}
</style>
