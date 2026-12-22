<template>
  <AdminShell
    title="角色与页面权限"
    description="角色权限只控制后台页面与菜单访问，多角色页面权限取并集。"
    breadcrumb="系统管理"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-table-toolbar">
          <div>
            <el-button type="primary" @click="openEditor()">新增角色</el-button>
            <span class="admin-muted">共 {{ rows.length }} 个角色</span>
          </div>
        </div>
        <el-table :data="rows" stripe row-key="id">
          <el-table-column prop="roleName" label="角色名称" min-width="150" />
          <el-table-column prop="description" label="说明" min-width="260" show-overflow-tooltip />
          <el-table-column prop="adminCount" label="管理员数" width="100" />
          <el-table-column prop="pageCount" label="页面数" width="90" />
          <el-table-column label="类型" width="110"
            ><template #default="{ row }"
              ><el-tag :type="row.isSuper ? 'danger' : 'info'" size="small">{{
                row.isSuper ? '超级管理员' : '普通角色'
              }}</el-tag></template
            ></el-table-column
          >
          <el-table-column label="状态" width="90"
            ><template #default="{ row }"
              ><AdminStatusTag :status="row.statusLabel" :label="row.statusLabel" /></template
          ></el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }"
              ><el-button link type="primary" @click="openEditor(row)">编辑</el-button
              ><el-button link type="primary" :disabled="row.isSuper" @click="openPermissions(row)"
                >页面权限</el-button
              ><el-button
                link
                :type="row.status === 1 ? 'danger' : 'success'"
                @click="toggleStatus(row)"
                >{{ row.status === 1 ? '停用' : '启用' }}</el-button
              ></template
            >
          </el-table-column>
        </el-table>
      </section>
    </div>
    <el-drawer v-model="editorVisible" :title="editingId ? '编辑角色' : '新增角色'" size="460px">
      <el-form label-position="top"
        ><el-form-item label="角色名称"><el-input v-model="draft.roleName" /></el-form-item
        ><el-form-item label="角色说明"
          ><el-input v-model="draft.description" type="textarea" :rows="4" /></el-form-item
        ><el-form-item label="状态"
          ><el-radio-group v-model="draft.status"
            ><el-radio :value="1">启用</el-radio
            ><el-radio :value="2">禁用</el-radio></el-radio-group
          ></el-form-item
        ></el-form
      >
      <template #footer
        ><el-button @click="editorVisible = false">取消</el-button
        ><el-button type="primary" @click="saveEditor">保存</el-button></template
      >
    </el-drawer>
    <el-dialog v-model="permissionVisible" title="页面权限配置" width="620px">
      <p class="permission-hint">
        角色“{{ permissionRole?.roleName }}”可访问以下页面。未勾选页面返回 403。
      </p>
      <el-checkbox-group v-model="selectedPages" class="page-checkboxes">
        <el-checkbox v-for="page in availablePages" :key="page.id" :value="page.id">{{
          page.name
        }}</el-checkbox>
      </el-checkbox-group>
      <template #footer
        ><el-button @click="permissionVisible = false">取消</el-button
        ><el-button type="primary" @click="savePermissions">保存权限</el-button></template
      >
    </el-dialog>
  </AdminShell>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import {
  getRolePagePermissions,
  getRolePages,
  getRoles,
  saveRole,
  saveRolePagePermissions,
  updateRoleStatus,
} from '@/api/system/roles'

const rows = ref([])
const editorVisible = ref(false)
const permissionVisible = ref(false)
const editingId = ref('')
const permissionRole = ref(null)
const selectedPages = ref([])
const draft = reactive({ roleName: '', description: '', status: 1 })
const availablePages = ref([])

document.title = '角色与页面权限 · 正式男士正装运营管理'

async function loadRoles() {
  rows.value = (await getRoles()).map((row) => ({
    ...row,
    description: row.roleDesc,
    isSuper: row.superRole,
    statusLabel: row.status === 1 ? '启用' : '禁用',
  }))
}

function openEditor(row) {
  editingId.value = row?.id ?? ''
  Object.assign(
    draft,
    row
      ? { roleName: row.roleName, description: row.description, status: row.status }
      : { roleName: '', description: '', status: 1 },
  )
  editorVisible.value = true
}

async function saveEditor() {
  if (!draft.roleName) {
    ElMessage.warning('请输入角色名称')
    return
  }
  await saveRole({
    id: editingId.value || null,
    roleName: draft.roleName,
    roleDesc: draft.description,
    status: draft.status,
  })
  editorVisible.value = false
  await loadRoles()
  ElMessage.success('角色已保存')
}

async function openPermissions(row) {
  permissionRole.value = row
  selectedPages.value = await getRolePagePermissions(row.id)
  permissionVisible.value = true
}

async function savePermissions() {
  await saveRolePagePermissions({
    roleId: permissionRole.value.id,
    pageIds: selectedPages.value,
  })
  permissionVisible.value = false
  await loadRoles()
  ElMessage.success('页面权限已保存，相关管理员重新查询菜单后生效')
}

async function toggleStatus(row) {
  const confirmed = await ElMessageBox.confirm(
    `确认${row.status === 1 ? '停用' : '启用'}角色“${row.roleName}”？`,
    '角色状态',
    { type: 'warning' },
  )
    .then(() => true)
    .catch(() => false)
  if (!confirmed) {
    return
  }
  await updateRoleStatus({ id: row.id, status: row.status === 1 ? 2 : 1 })
  await loadRoles()
  ElMessage.success('角色状态已更新')
}

onMounted(async () => {
  await Promise.all([loadRoles(), getRolePages().then((pages) => {
    availablePages.value = pages.filter((page) => !page.superOnly)
  })])
})
</script>

<style scoped>
.permission-hint {
  margin: 0 0 16px;
  color: var(--admin-text-secondary);
  font-size: 13px;
}
.page-checkboxes {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px 16px;
}
</style>
