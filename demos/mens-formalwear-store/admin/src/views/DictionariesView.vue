<template>
  <AdminShell
    title="业务字典"
    description="按分类、场景、版型、面料、快递公司和售后原因维护字典项及启停状态。"
    breadcrumb="商品与库存"
  >
    <div class="admin-page dictionary-layout">
      <aside class="admin-card dictionary-groups">
        <button
          v-for="group in dictionaryGroups"
          :key="group.code"
          type="button"
          :class="{ active: activeType === group.code }"
          @click="activeType = group.code"
        >
          <span>{{ group.label }}</span><small>{{ group.activeCount }}/{{ group.count }}</small>
        </button>
      </aside>
      <section class="admin-card">
        <div class="admin-card-header">
          <div class="admin-list-heading">
            <el-button type="primary" @click="openEditor()">新增字典项</el-button>
            <div>
              <h2>{{ activeGroup?.label }}</h2>
              <p>被业务数据引用的字典项只能停用或逻辑删除。</p>
            </div>
          </div>
          <el-button @click="loadDictionaries">刷新</el-button>
        </div>
        <el-table :data="filteredItems" stripe>
          <el-table-column prop="code" label="字典编码" width="140" />
          <el-table-column prop="name" label="显示名称" min-width="180" />
          <el-table-column prop="sort" label="排序" width="80" />
          <el-table-column label="状态" width="90"
            ><template #default="{ row }"
              ><AdminStatusTag :status="row.statusLabel" :label="row.statusLabel" /></template
          ></el-table-column>
          <el-table-column label="是否使用中" width="110"
            ><template #default="{ row }">{{
              row.referenced ? '是' : '否'
            }}</template></el-table-column
          >
          <el-table-column label="操作" width="210"
            ><template #default="{ row }"
              ><el-button link type="primary" @click="openEditor(row)">编辑</el-button
              ><el-button
                link
                :type="row.status === 1 ? 'danger' : 'success'"
                @click="toggleStatus(row)"
                >{{ row.status === 1 ? '停用' : '启用' }}</el-button
              ><el-button
                link
                type="danger"
                :disabled="row.referenced"
                @click="removeItem(row)"
                >删除</el-button
              ></template
            ></el-table-column
          >
        </el-table>
      </section>
    </div>
    <el-drawer
      v-model="editorVisible"
      :title="editingId ? '编辑字典项' : '新增字典项'"
      size="440px"
    >
      <el-form label-position="top"
        ><el-form-item label="字典分组"
          ><el-input :model-value="activeGroup?.label" disabled /></el-form-item
        ><el-form-item label="字典编码"
          ><el-input v-model="draft.code" :disabled="Boolean(editingId)" /></el-form-item
        ><el-form-item label="显示名称"><el-input v-model="draft.name" /></el-form-item
        ><el-form-item label="排序"><el-input-number v-model="draft.sort" :min="0" /></el-form-item
        ><el-form-item label="状态"
          ><el-radio-group v-model="draft.status"
            ><el-radio :value="1">启用</el-radio
            ><el-radio :value="2">停用</el-radio></el-radio-group
          ></el-form-item
        ></el-form
      >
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
  deleteDictionary,
  getDictionaries,
  saveDictionary,
  updateDictionaryStatus,
} from '@/api/catalog/dictionaries'

const groups = [
  { code: 'CATEGORY', label: '商品分类' },
  { code: 'SCENE', label: '场景' },
  { code: 'FIT', label: '版型' },
  { code: 'FABRIC', label: '面料类别' },
  { code: 'COLOR_CATEGORY', label: '颜色类别' },
  { code: 'COURIER', label: '快递公司' },
  { code: 'AFTER_SALE_REASON', label: '售后原因' },
]
const activeType = ref('CATEGORY')
const items = ref([])
const editorVisible = ref(false)
const editingId = ref('')
const draft = reactive({ code: '', name: '', extraText: '', sort: 1, status: 1 })
const filteredItems = computed(() =>
  items.value.filter((item) => item.dictType === activeType.value),
)
const activeGroup = computed(() =>
  groups.find((group) => group.code === activeType.value),
)
const dictionaryGroups = computed(() =>
  groups.map((group) => {
    const groupItems = items.value.filter((item) => item.dictType === group.code)
    return {
      ...group,
      count: groupItems.length,
      activeCount: groupItems.filter((item) => item.status === 1).length,
    }
  }),
)

document.title = '业务字典 · 正式男士正装运营管理'

function openEditor(row) {
  editingId.value = row?.id ?? ''
  Object.assign(
    draft,
    row
      ? {
          code: row.code,
          name: row.name,
          extraText: row.extraText || '',
          sort: row.sort,
          status: row.status,
        }
      : { code: '', name: '', extraText: '', sort: 1, status: 1 },
  )
  editorVisible.value = true
}
async function saveEditor() {
  if (!draft.code || !draft.name) {
    ElMessage.warning('请输入编码和名称')
    return
  }
  await saveDictionary({
    id: editingId.value || null,
    dictType: activeType.value,
    itemCode: draft.code,
    itemName: draft.name,
    extraText: draft.extraText || null,
    sortNo: draft.sort,
    status: draft.status,
  })
  editorVisible.value = false
  await loadDictionaries()
  ElMessage.success('字典项已保存')
}
async function toggleStatus(row) {
  const confirmed = await ElMessageBox.confirm(
    `确认${row.status === 1 ? '停用' : '启用'}“${row.name}”？`,
    '字典状态',
    { type: 'warning' },
  )
    .then(() => true)
    .catch(() => false)
  if (!confirmed) {
    return
  }
  await updateDictionaryStatus({ id: row.id, status: row.status === 1 ? 2 : 1 })
  await loadDictionaries()
  ElMessage.success('字典状态已更新')
}

async function removeItem(row) {
  const confirmed = await ElMessageBox.confirm(
    `确认逻辑删除“${row.name}”？`,
    '删除字典项',
    { type: 'warning' },
  )
    .then(() => true)
    .catch(() => false)
  if (!confirmed) {
    return
  }
  await deleteDictionary(row.id)
  await loadDictionaries()
  ElMessage.success('字典项已删除')
}

async function loadDictionaries() {
  items.value = (await getDictionaries()).map((item) => ({
    ...item,
    code: item.itemCode,
    name: item.itemName,
    sort: item.sortNo,
    statusLabel: item.status === 1 ? '启用' : '停用',
  }))
}

onMounted(loadDictionaries)
</script>

<style scoped>
.dictionary-layout {
  grid-template-columns: 220px minmax(0, 1fr);
  display: grid;
  align-items: start;
}
.dictionary-groups {
  display: grid;
  gap: 4px;
  padding: 10px;
}
.dictionary-groups button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 42px;
  padding: 0 12px;
  color: var(--admin-text-regular);
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}
.dictionary-groups button.active {
  color: #fff;
  background: var(--el-color-primary);
}
.dictionary-groups small {
  font-size: 12px;
}
@media (max-width: 900px) {
  .dictionary-layout {
    grid-template-columns: 1fr;
  }
}
</style>
