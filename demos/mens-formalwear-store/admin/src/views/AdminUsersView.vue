<template>
  <AdminShell
    title="管理员账号"
    description="维护管理员账号、分配角色、启停账号和重置密码。仅超级管理员可访问。"
    breadcrumb="系统管理"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar">
          <div class="admin-query-item">
            <span>用户名或姓名</span
            ><el-input v-model="query.keyword" placeholder="请输入用户名或姓名" clearable />
          </div>
          <div class="admin-query-item">
            <span>账号状态</span
            ><el-select v-model="query.status" placeholder="全部"
                ><el-option label="全部" value="" /><el-option label="启用" :value="1" /><el-option
                  label="禁用"
                  :value="2"
            /></el-select>
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" @click="loadUsers">查询</el-button
            ><el-button @click="resetQuery">重置</el-button>
          </div>
        </div>
      </section>
      <section class="admin-card">
        <div class="admin-table-toolbar">
          <div>
            <el-button type="primary" @click="openEditor()">新增管理员</el-button>
            <span class="admin-muted">共 {{ filteredRows.length }} 个管理员账号</span>
          </div>
          <el-button @click="loadUsers">刷新</el-button>
        </div>
        <el-table :data="filteredRows" stripe row-key="id">
          <el-table-column prop="username" label="用户名" min-width="140" />
          <el-table-column prop="displayName" label="显示名称" width="130" />
          <el-table-column label="角色" min-width="220"
            ><template #default="{ row }"
              ><div class="tag-list">
                <el-tag v-for="role in row.roles" :key="role" size="small">{{ role }}</el-tag>
              </div></template
            ></el-table-column
          >
          <el-table-column prop="lastLoginAt" label="最后登录" min-width="180" />
          <el-table-column prop="createdAt" label="创建时间" min-width="180" />
          <el-table-column label="状态" width="90"
            ><template #default="{ row }"
              ><AdminStatusTag :status="row.statusLabel" :label="row.statusLabel" /></template
          ></el-table-column>
          <el-table-column label="操作" width="240" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEditor(row)">编辑</el-button>
              <el-button link type="warning" @click="resetPassword(row)">重置密码</el-button>
              <el-button
                link
                :type="row.status === 1 ? 'danger' : 'success'"
                @click="toggleStatus(row)"
                >{{ row.status === 1 ? '禁用' : '启用' }}</el-button
              >
            </template>
          </el-table-column>
        </el-table>
      </section>
    </div>

    <el-drawer
      v-model="editorVisible"
      :title="editingId ? '编辑管理员' : '新增管理员'"
      size="480px"
    >
      <el-form :model="draft" label-position="top">
        <el-form-item label="用户名"
          ><el-input v-model="draft.username" :disabled="Boolean(editingId)"
        /></el-form-item>
        <el-form-item label="显示名称"><el-input v-model="draft.displayName" /></el-form-item>
        <el-form-item label="登录密码">
          <el-input
            v-model="draft.password"
            type="password"
            show-password
            :placeholder="editingId ? '留空表示不修改密码' : '请输入至少 8 位密码'"
          />
        </el-form-item>
        <el-form-item label="分配角色"
          ><el-select v-model="draft.roleIds" multiple style="width: 100%"
            ><el-option
              v-for="role in roleOptions.filter((item) => item.status === 1)"
              :key="role.id"
              :label="role.roleName"
              :value="role.id" /></el-select
        ></el-form-item>
        <el-form-item label="账号状态"
          ><el-radio-group v-model="draft.status"
            ><el-radio :value="1">启用</el-radio
            ><el-radio :value="2">禁用</el-radio></el-radio-group
          ></el-form-item
        >
      </el-form>
      <template #footer
        ><el-button @click="editorVisible = false">取消</el-button
        ><el-button type="primary" @click="saveEditor">保存</el-button></template
      >
    </el-drawer>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import {
  getAdminUsers,
  resetAdminPassword,
  saveAdminUser,
  updateAdminUserStatus,
} from '@/api/system/admin-users'
import { getRoles } from '@/api/system/roles'

const rows = ref([])
const roleOptions = ref([])
const query = reactive({ keyword: '', status: '' })
const editorVisible = ref(false)
const editingId = ref('')
const draft = reactive({
  username: '',
  displayName: '',
  password: '',
  roleIds: [],
  status: 1,
})
const filteredRows = computed(() => rows.value)

document.title = '管理员账号 · 正式男士正装运营管理'

async function loadUsers() {
  rows.value = (await getAdminUsers(query)).map((row) => ({
    ...row,
    statusLabel: row.status === 1 ? '启用' : '禁用',
  }))
}

async function loadRoleOptions() {
  roleOptions.value = await getRoles()
}

function resetQuery() {
  query.keyword = ''
  query.status = ''
  loadUsers()
}

function openEditor(row) {
  editingId.value = row?.id ?? ''
  Object.assign(
    draft,
    row
      ? {
          username: row.username,
          displayName: row.displayName,
          password: '',
          roleIds: [...row.roleIds],
          status: row.status,
        }
      : { username: '', displayName: '', password: '', roleIds: [], status: 1 },
  )
  editorVisible.value = true
}

async function saveEditor() {
  if (!draft.username || !draft.displayName || !draft.roleIds.length) {
    ElMessage.warning('请完整填写用户名、显示名称并分配角色')
    return
  }
  if (!editingId.value && draft.password.length < 8) {
    ElMessage.warning('新增管理员必须设置至少 8 位密码')
    return
  }
  await saveAdminUser({
    id: editingId.value || null,
    username: draft.username,
    displayName: draft.displayName,
    password: draft.password || null,
    roleIds: draft.roleIds,
    status: draft.status,
  })
  editorVisible.value = false
  await loadUsers()
  ElMessage.success('管理员账号已保存')
}

async function resetPassword(row) {
  const result = await ElMessageBox.prompt(
    `请输入管理员“${row.displayName}”的新密码，重置后既有 token 会立即失效。`,
    '重置密码',
    {
      inputType: 'password',
      inputPattern: /^.{8,64}$/,
      inputErrorMessage: '密码长度应为 8 至 64 位',
    },
  ).catch(() => null)
  if (!result) {
    return
  }
  await resetAdminPassword({ id: row.id, password: result.value })
  ElMessage.success('密码已重置')
}

async function toggleStatus(row) {
  const action = row.status === 1 ? '禁用' : '启用'
  const confirmed = await ElMessageBox.confirm(
    `确认${action}管理员“${row.displayName}”？`,
    `${action}账号`,
    { type: 'warning' },
  )
    .then(() => true)
    .catch(() => false)
  if (!confirmed) {
    return
  }
  await updateAdminUserStatus({ id: row.id, status: row.status === 1 ? 2 : 1 })
  await loadUsers()
  ElMessage.success(`账号已${action}`)
}

onMounted(async () => {
  await Promise.all([loadUsers(), loadRoleOptions()])
})
</script>

<style scoped>
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
