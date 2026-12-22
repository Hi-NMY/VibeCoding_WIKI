<template>
  <AccountShell
    eyebrow="MEMBER PROFILE / 个人资料"
    title="你的账户资料"
    description="维护昵称、头像、性别和生日。手机号、注册时间和账号状态不可在此修改。"
  >
    <form class="profile-card portal-panel" @submit.prevent="saveProfile">
      <div class="profile-avatar">
        <div>
          <img v-if="form.avatarUrl" :src="form.avatarUrl" alt="顾客头像" />
          <span v-else>{{ form.nickname.slice(0, 1) || '正' }}</span>
        </div>
        <label>
          <input type="file" accept="image/png,image/jpeg,image/webp" @change="selectAvatar" />
          <span>更换头像</span>
        </label>
        <small>支持 JPG、PNG、WebP，建议使用清晰正装头像。</small>
      </div>

      <div class="portal-form-grid profile-form">
        <label class="portal-field">
          <span>昵称</span>
          <input v-model.trim="form.nickname" class="portal-input" maxlength="24" />
          <small v-if="errors.nickname" class="portal-field-error">{{ errors.nickname }}</small>
        </label>
        <label class="portal-field">
          <span>手机号</span>
          <input :value="profile?.phone || ''" class="portal-input" disabled />
        </label>
        <div class="portal-field">
          <span>性别</span>
          <div class="portal-choice-row">
            <button
              v-for="gender in genders"
              :key="gender.value"
              type="button"
              :class="{ active: form.gender === gender.value }"
              @click="form.gender = gender.value"
            >
              {{ gender.label }}
            </button>
          </div>
        </div>
        <label class="portal-field">
          <span>生日</span>
          <input
            v-model.trim="form.birthday"
            class="portal-input"
            type="text"
            inputmode="numeric"
            placeholder="YYYY-MM-DD"
          />
          <small v-if="errors.birthday" class="portal-field-error">{{ errors.birthday }}</small>
        </label>
      </div>

      <dl class="account-meta">
        <div>
          <dt>注册时间</dt>
          <dd>{{ profile?.createdAt || '—' }}</dd>
        </div>
        <div>
          <dt>账号状态</dt>
          <dd>
            <span class="portal-badge is-success">{{ profile?.status === 2 ? '禁用' : '正常' }}</span>
          </dd>
        </div>
      </dl>

      <footer>
        <button class="portal-button portal-button-primary" type="submit">保存资料</button>
      </footer>
    </form>
  </AccountShell>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'

import AccountShell from '@/components/account/AccountShell.vue'
import { useToast } from '@/composables/useToast'
import {
  getCustomerProfile,
  updateCustomerProfile,
  uploadCustomerAvatar,
} from '@/api/account/profile'

const { showToast } = useToast()
const genders = [
  { label: '男', value: 1 },
  { label: '女', value: 2 },
  { label: '未设置', value: 3 },
]
const profile = ref(null)
const form = reactive({
  nickname: '',
  avatarUrl: '',
  gender: 3,
  birthday: '',
})
const errors = reactive({ nickname: '', birthday: '' })
const uploading = ref(false)

document.title = '个人资料 · 正式男士正装'

async function loadProfile() {
  const data = await getCustomerProfile()
  profile.value = data
  Object.assign(form, {
    nickname: data.nickname || '',
    avatarUrl: data.avatarUrl || '',
    gender: data.gender || 3,
    birthday: data.birthday || '',
  })
}

async function selectAvatar(event) {
  const file = event.target.files?.[0]
  if (!file) {
    return
  }
  try {
    uploading.value = true
    const uploaded = await uploadCustomerAvatar(file)
    form.avatarUrl = uploaded.url
    showToast('头像已上传，保存资料后生效')
  } finally {
    uploading.value = false
  }
}

async function saveProfile() {
  errors.nickname = form.nickname ? '' : '请输入昵称'
  errors.birthday = /^\d{4}-\d{2}-\d{2}$/.test(form.birthday) ? '' : '生日格式应为 YYYY-MM-DD'
  if (errors.nickname || errors.birthday) {
    return
  }
  const data = await updateCustomerProfile({
    phone: profile.value?.phone,
    nickname: form.nickname,
    avatarUrl: form.avatarUrl || null,
    gender: form.gender,
    birthday: form.birthday || null,
  })
  profile.value = data
  showToast('个人资料已保存')
}

onMounted(loadProfile)
</script>

<style scoped>
.profile-card {
  padding: 32px;
}

.profile-avatar {
  display: flex;
  align-items: center;
  gap: 20px;
  padding-bottom: 28px;
  border-bottom: 1px solid var(--portal-line);
}

.profile-avatar > div {
  display: grid;
  width: 88px;
  height: 88px;
  color: #fff;
  background: var(--portal-ink);
  border-radius: 50%;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 38px;
  place-items: center;
}

.profile-avatar > div img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.profile-avatar label {
  cursor: pointer;
}

.profile-avatar label input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.profile-avatar label span {
  display: inline-flex;
  align-items: center;
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid var(--portal-line);
  font-size: 13px;
}

.profile-avatar small {
  display: block;
  margin-top: 9px;
  color: var(--portal-muted);
  font-size: 12px;
}

.profile-form {
  margin-top: 28px;
}

.account-meta {
  margin: 30px 0 0;
}

.account-meta > div {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 15px 0;
  border-top: 1px solid var(--portal-line);
  font-size: 13px;
}

.account-meta dt {
  color: var(--portal-muted);
}

.account-meta dd {
  margin: 0;
}

.profile-card footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 26px;
  padding-top: 22px;
  border-top: 1px solid var(--portal-line);
}

@media (max-width: 560px) {
  .profile-card {
    padding: 22px 18px;
  }

  .profile-avatar {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
