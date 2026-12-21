<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <el-form :model="query" label-position="top" @submit.prevent="runQuery">
          <div class="query-grid">
            <el-form-item label="账号或昵称">
              <el-input
                v-model.trim="query.keyword"
                clearable
                placeholder="请输入管理员账号或昵称"
                :prefix-icon="Search"
                @keyup.enter="runQuery"
              />
            </el-form-item>
            <el-form-item label="账号状态">
              <el-select v-model="query.status" placeholder="全部状态" clearable>
                <el-option label="启用" :value="1" />
                <el-option label="停用" :value="2" />
              </el-select>
            </el-form-item>
            <el-form-item label="创建时间">
              <el-date-picker
                v-model="query.dateRange"
                type="daterange"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                range-separator="至"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
            <div class="query-actions">
              <el-button type="primary" :icon="Search" :loading="loading" @click="runQuery">
                查询
              </el-button>
              <el-button :icon="RotateCcw" @click="resetQuery">重置</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>管理员账号</h2>
        <div class="table-action-row__right">
          <el-button type="primary" :icon="Plus" @click="openCreateDialog">新增管理员</el-button>
          <el-tooltip content="刷新列表" placement="bottom">
            <el-button
              :icon="RefreshCw"
              circle
              aria-label="刷新管理员列表"
              :loading="loading"
              @click="loadAdmins"
            />
          </el-tooltip>
        </div>
      </header>

      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="admins"
          row-key="adminId"
          empty-text="暂无管理员账号"
        >
          <el-table-column prop="username" label="账号" min-width="190">
            <template #default="{ row }">
              <span class="account-cell">
                <span class="account-avatar">{{ displayInitial(row.nickname, row.username) }}</span>
                <span class="account-name">
                  <strong>{{ row.username }}</strong>
                  <small v-if="row.current">当前登录账号</small>
                </span>
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="nickname" label="昵称" min-width="150" show-overflow-tooltip />
          <el-table-column label="角色" min-width="140">
            <template #default>
              <el-tag type="info" effect="plain">商城管理员</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="112" align="center">
            <template #default="{ row }">
              <el-tooltip
                :disabled="!row.current"
                content="当前账号不可停用"
                placement="top"
              >
                <span>
                  <el-switch
                    v-model="row.status"
                    :active-value="1"
                    :inactive-value="2"
                    inline-prompt
                    active-text="启"
                    inactive-text="停"
                    :disabled="row.current || loading"
                    :before-change="() => beforeStatusChange(row)"
                    :aria-label="`${row.nickname}账号状态`"
                  />
                </span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column prop="createdAt" label="创建时间" min-width="178" />
          <el-table-column label="操作" width="126" fixed="right" align="center">
            <template #default="{ row }">
              <el-button
                v-if="row.current"
                link
                type="primary"
                :icon="Pencil"
                class="nowrap-action"
                @click="openSelfDialog(row)"
              >
                编辑本人
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="table-pagination">
        <el-pagination
          v-model:current-page="pageNum"
          background
          layout="total, prev, pager, next"
          :total="total"
          :page-size="pageSize"
          @current-change="loadAdmins"
        />
      </div>
    </section>

    <el-dialog
      v-model="formDialog.visible"
      :title="formMode === 'create' ? '新增管理员' : '编辑本人资料'"
      width="540px"
      align-center
      destroy-on-close
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-position="top"
        @submit.prevent="submitAdminForm"
      >
        <el-form-item label="登录账号" prop="username">
          <el-input
            v-model.trim="form.username"
            :disabled="formMode === 'self'"
            placeholder="请输入管理员登录账号"
          />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input
            v-model.trim="form.nickname"
            maxlength="20"
            show-word-limit
            placeholder="请输入管理员昵称"
          />
        </el-form-item>

        <template v-if="formMode === 'create'">
          <el-form-item label="初始密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              show-password
              autocomplete="new-password"
              placeholder="请输入 8 至 20 位字母与数字组合"
            />
          </el-form-item>
          <el-form-item label="确认初始密码" prop="confirmPassword">
            <el-input
              v-model="form.confirmPassword"
              type="password"
              show-password
              autocomplete="new-password"
              placeholder="请再次输入初始密码"
            />
          </el-form-item>
        </template>

        <template v-else>
          <el-form-item label="同时修改本人密码">
            <el-switch v-model="form.changePassword" />
          </el-form-item>
          <template v-if="form.changePassword">
            <el-form-item label="原密码" prop="originalPassword">
              <el-input
                v-model="form.originalPassword"
                type="password"
                show-password
                autocomplete="current-password"
                placeholder="请输入当前登录密码"
              />
            </el-form-item>
            <el-form-item label="新密码" prop="password">
              <el-input
                v-model="form.password"
                type="password"
                show-password
                autocomplete="new-password"
                placeholder="请输入 8 至 20 位字母与数字组合"
              />
            </el-form-item>
            <el-form-item label="确认新密码" prop="confirmPassword">
              <el-input
                v-model="form.confirmPassword"
                type="password"
                show-password
                autocomplete="new-password"
                placeholder="请再次输入新密码"
              />
            </el-form-item>
          </template>
        </template>

        <p class="dialog-note">
          <KeyRound :size="14" />
          用户名创建后不可修改，不提供查看或重置其他管理员密码。
        </p>
      </el-form>

      <template #footer>
        <el-button @click="formDialog.visible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="formDialog.submitting"
          @click="submitAdminForm"
        >
          {{ formMode === 'create' ? '创建账号' : '保存修改' }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="statusDialog.visible"
      :title="statusDialog.targetStatus === 1 ? '启用管理员' : '停用管理员'"
      width="430px"
      align-center
      :close-on-click-modal="false"
      @closed="cancelStatusChange"
    >
      <div class="status-confirm">
        <span
          class="status-confirm__icon"
          :class="statusDialog.targetStatus === 1 ? 'is-success' : 'is-danger'"
        >
          <ShieldCheck v-if="statusDialog.targetStatus === 1" :size="22" />
          <UserX v-else :size="22" />
        </span>
        <p>
          确认{{ statusDialog.targetStatus === 1 ? '启用' : '停用' }}
          <strong>{{ statusDialog.row?.nickname }}</strong> 的管理员账号吗？
        </p>
        <small v-if="statusDialog.targetStatus === 2">
          停用后该账号已有登录状态会立即失效。
        </small>
      </div>

      <template #footer>
        <el-button @click="statusDialog.visible = false">取消</el-button>
        <el-button
          :type="statusDialog.targetStatus === 2 ? 'danger' : 'primary'"
          :loading="statusDialog.submitting"
          @click="confirmStatusChange"
        >
          确认{{ statusDialog.targetStatus === 1 ? '启用' : '停用' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  changeCurrentAdminPassword,
  createAdminUser,
  listAdminUsers,
  updateAdminUserStatus,
  updateCurrentAdminProfile,
} from '@/api/account/admin-users'
import { useAdminAuthStore } from '@/store/modules/auth'
import {
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  UserX,
} from '@lucide/vue'

const router = useRouter()
const auth = useAdminAuthStore()
const loading = ref(false)
const admins = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = 10
const formRef = ref()
const formMode = ref('create')
const editingRow = ref(null)
let statusResolver = null

const query = reactive({
  keyword: '',
  status: '',
  dateRange: [],
})

const formDialog = reactive({
  visible: false,
  submitting: false,
})
const statusDialog = reactive({
  visible: false,
  submitting: false,
  row: null,
  targetStatus: 1,
})
const form = reactive({
  username: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  originalPassword: '',
  changePassword: false,
})

const passwordRule = {
  validator: (_rule, value, callback) => {
    if (!value) {
      callback(new Error('请输入密码'))
      return
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,20}$/.test(value)) {
      callback(new Error('密码需为 8 至 20 位并同时包含字母和数字'))
      return
    }
    callback()
  },
  trigger: 'blur',
}

const formRules = computed(() => ({
  username:
    formMode.value === 'create'
      ? [
          { required: true, message: '请输入管理员账号', trigger: 'blur' },
          {
            pattern: /^[A-Za-z][A-Za-z0-9_]{3,19}$/,
            message: '账号需以英文字母开头，长度为 4 至 20 位',
            trigger: 'blur',
          },
        ]
      : [],
  nickname: [
    { required: true, message: '请输入管理员昵称', trigger: 'blur' },
    { max: 20, message: '昵称不能超过 20 个字符', trigger: 'blur' },
  ],
  password:
    formMode.value === 'create' || form.changePassword ? [passwordRule] : [],
  confirmPassword:
    formMode.value === 'create' || form.changePassword
      ? [
          {
            validator: (_rule, value, callback) => {
              if (!value) {
                callback(new Error('请再次输入密码'))
                return
              }
              if (value !== form.password) {
                callback(new Error('两次输入的密码不一致'))
                return
              }
              callback()
            },
            trigger: 'blur',
          },
        ]
      : [],
  originalPassword:
    formMode.value === 'self' && form.changePassword
      ? [{ required: true, message: '请输入当前登录密码', trigger: 'blur' }]
      : [],
}))

function normalizeAdmin(item) {
  return {
    ...item,
    current: item.adminId === auth.admin?.adminId,
  }
}

async function loadAdmins() {
  loading.value = true
  try {
    const result = await listAdminUsers({
      pageNum: pageNum.value,
      pageSize,
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
      startDate: query.dateRange?.[0] || undefined,
      endDate: query.dateRange?.[1] || undefined,
    })
    admins.value = (result.content || []).map(normalizeAdmin)
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    ElMessage.error(error?.message || '管理员列表加载失败')
  } finally {
    loading.value = false
  }
}

function runQuery() {
  pageNum.value = 1
  loadAdmins()
}

function resetQuery() {
  query.keyword = ''
  query.status = ''
  query.dateRange = []
  pageNum.value = 1
  loadAdmins()
}

function openCreateDialog() {
  formMode.value = 'create'
  editingRow.value = null
  Object.assign(form, {
    username: '',
    nickname: '',
    password: '',
    confirmPassword: '',
    originalPassword: '',
    changePassword: false,
  })
  formDialog.visible = true
}

function openSelfDialog(row) {
  formMode.value = 'self'
  editingRow.value = row
  Object.assign(form, {
    username: row.username,
    nickname: row.nickname,
    password: '',
    confirmPassword: '',
    originalPassword: '',
    changePassword: false,
  })
  formDialog.visible = true
}

function resetForm() {
  formRef.value?.resetFields()
  editingRow.value = null
}

async function submitAdminForm() {
  if (formDialog.submitting) return
  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  formDialog.submitting = true
  try {
    if (formMode.value === 'create') {
      await createAdminUser({
        username: form.username.trim(),
        nickname: form.nickname.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      })
      ElMessage.success('管理员账号已创建')
      await loadAdmins()
    } else if (editingRow.value) {
      const profile = await updateCurrentAdminProfile({
        nickname: form.nickname.trim(),
        avatarUrl: auth.admin?.avatarUrl || null,
      })
      auth.updateAdmin(profile)
      if (form.changePassword) {
        await changeCurrentAdminPassword({
          originalPassword: form.originalPassword,
          newPassword: form.password,
          confirmPassword: form.confirmPassword,
        })
        auth.logoutLocal()
        ElMessage.success('本人资料和密码已更新，请重新登录')
        await router.replace('/admin/login')
      } else {
        ElMessage.success('本人资料已更新')
        await loadAdmins()
      }
    }
    formDialog.visible = false
  } catch (error) {
    ElMessage.error(error?.message || '管理员账号保存失败')
  } finally {
    formDialog.submitting = false
  }
}

function beforeStatusChange(row) {
  const targetStatus = row.status === 1 ? 2 : 1

  if (row.current && targetStatus === 2) {
    ElMessage.warning('不能停用当前登录账号')
    return false
  }

  statusDialog.row = row
  statusDialog.targetStatus = targetStatus
  statusDialog.visible = true
  return new Promise((resolve) => {
    statusResolver = resolve
  })
}

async function confirmStatusChange() {
  if (!statusDialog.row || statusDialog.submitting) return
  statusDialog.submitting = true
  try {
    await updateAdminUserStatus({
      adminId: statusDialog.row.adminId,
      status: statusDialog.targetStatus,
    })
    statusResolver?.(true)
    statusResolver = null
    statusDialog.visible = false
    ElMessage.success(statusDialog.targetStatus === 1 ? '管理员账号已启用' : '管理员账号已停用')
    await loadAdmins()
  } catch (error) {
    statusResolver?.(false)
    statusResolver = null
    ElMessage.error(error?.message || '管理员状态更新失败')
  } finally {
    statusDialog.submitting = false
  }
}

function cancelStatusChange() {
  if (!statusResolver) return
  statusResolver(false)
  statusResolver = null
}

function displayInitial(nickname, username) {
  return (nickname || username || '管').charAt(0)
}

onMounted(loadAdmins)
</script>

<style scoped>
.account-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.account-avatar {
  display: inline-grid;
  place-items: center;
  flex: 0 0 30px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  color: #fbf8f4;
  background: #7a563d;
  font-size: 12px;
  font-weight: 650;
}

.account-name {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.account-name strong {
  color: #2d2318;
  font-size: 12px;
}

.account-name small {
  color: #2e5040;
  font-size: 11px;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.nowrap-action {
  white-space: nowrap;
}

.dialog-note {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 7px;
  color: #73675c;
  background: #f4f0ec;
  font-size: 12px;
  line-height: 1.6;
}

.status-confirm {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 12px 18px 8px;
  text-align: center;
}

.status-confirm__icon {
  display: inline-grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

.status-confirm__icon.is-success {
  color: #3f6a55;
  background: #e8f0ec;
}

.status-confirm__icon.is-danger {
  color: #9c3936;
  background: #f5e8e7;
}

.status-confirm p {
  color: #564a40;
  font-size: 14px;
}

.status-confirm small {
  color: #675b50;
  font-size: 12px;
}
</style>
