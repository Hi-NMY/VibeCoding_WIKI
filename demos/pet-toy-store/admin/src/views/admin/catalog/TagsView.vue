<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  CircleOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from '@lucide/vue'
import { createTag, getTags, updateTag } from '@/api/catalog/tags'

const groupTypes = { size: 1, age: 2, chew: 3, material: 4, interaction: 5 }
const typeGroups = Object.fromEntries(
  Object.entries(groupTypes).map(([key, value]) => [value, key]),
)

const tagGroups = [
  { key: 'size', label: '体型' },
  { key: 'age', label: '年龄段' },
  { key: 'chew', label: '咀嚼强度' },
  { key: 'material', label: '材质' },
  { key: 'interaction', label: '互动方式' },
]

const tags = ref([])
const allTags = ref([])

const activeGroup = ref('size')
const query = reactive({ keyword: '', status: 'ALL' })
const appliedQuery = reactive({ keyword: '', status: 'ALL' })
const drawerOpen = ref(false)
const editingId = ref('')
const formRef = ref()
const saving = ref(false)
const refreshLoading = ref(false)
const disableTarget = ref(null)
const disableDialogOpen = ref(false)

const form = reactive({
  group: 'size',
  name: '',
  sort: 1,
  status: 1,
})

const formRules = {
  name: [
    { required: true, message: '请输入标签值', trigger: 'blur' },
    { min: 1, max: 20, message: '标签值应为 1 至 20 个字符', trigger: 'blur' },
  ],
  sort: [{ required: true, message: '请输入排序值', trigger: 'change' }],
  status: [{ required: true, message: '请选择标签状态', trigger: 'change' }],
}

const groupCounts = computed(() =>
  Object.fromEntries(
    tagGroups.map((group) => [
      group.key,
      allTags.value.filter((tag) => tag.group === group.key).length,
    ]),
  ),
)

const activeGroupLabel = computed(
  () => tagGroups.find((group) => group.key === activeGroup.value)?.label || '',
)

const filteredTags = computed(() =>
  tags.value
    .filter((item) => {
      const matchesGroup = item.group === activeGroup.value
      const matchesKeyword =
        !appliedQuery.keyword || item.name.includes(appliedQuery.keyword.trim())
      const matchesStatus =
        appliedQuery.status === 'ALL' || String(item.status) === appliedQuery.status
      return matchesGroup && matchesKeyword && matchesStatus
    })
    .sort((left, right) => left.sort - right.sort),
)

function normalizeTag(item) {
  return {
    id: item.id,
    no: item.tagNo,
    group: typeGroups[item.tagType],
    name: item.tagName,
    sort: item.sortNo,
    productCount: item.productCount,
    status: item.status,
    updatedAt: item.updatedAt,
  }
}

async function loadTags() {
  try {
    const [list, allList] = await Promise.all([
      getTags({
        tagType: groupTypes[activeGroup.value],
        keyword: appliedQuery.keyword.trim() || undefined,
        status: appliedQuery.status === 'ALL' ? undefined : Number(appliedQuery.status),
      }),
      getTags({}),
    ])
    tags.value = (list || []).map(normalizeTag)
    allTags.value = (allList || []).map(normalizeTag)
  } catch (error) {
    ElMessage.error(error?.message || '标签加载失败')
  }
}

watch(activeGroup, () => {
  query.keyword = ''
  query.status = 'ALL'
  appliedQuery.keyword = ''
  appliedQuery.status = 'ALL'
  loadTags()
})

function applyQuery() {
  appliedQuery.keyword = query.keyword
  appliedQuery.status = query.status
  loadTags()
}

function resetQuery() {
  query.keyword = ''
  query.status = 'ALL'
  applyQuery()
}

async function refreshTable() {
  refreshLoading.value = true
  try {
    await loadTags()
    ElMessage.success(`${activeGroupLabel.value}标签已刷新`)
  } finally {
    refreshLoading.value = false
  }
}

function openCreate() {
  editingId.value = ''
  Object.assign(form, {
    group: activeGroup.value,
    name: '',
    sort: Math.max(0, ...filteredTags.value.map((item) => item.sort)) + 1,
    status: 1,
  })
  drawerOpen.value = true
}

function openEdit(tag) {
  editingId.value = tag.id
  Object.assign(form, {
    group: tag.group,
    name: tag.name,
    sort: tag.sort,
    status: tag.status,
  })
  drawerOpen.value = true
}

async function saveTag() {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      tagType: groupTypes[form.group],
      tagName: form.name.trim(),
      sortNo: Number(form.sort),
      status: form.status,
    }
    if (editingId.value) {
      await updateTag(editingId.value, payload)
      ElMessage.success('标签值已更新')
    } else {
      await createTag(payload)
      ElMessage.success('标签值已创建')
    }
    drawerOpen.value = false
    await loadTags()
  } catch (error) {
    ElMessage.error(error?.message || '标签保存失败')
  } finally {
    saving.value = false
  }
}

async function moveTag(tag, direction) {
  const sorted = filteredTags.value
  const index = sorted.findIndex((item) => item.id === tag.id)
  const targetIndex = index + direction
  if (targetIndex < 0 || targetIndex >= sorted.length) return
  const target = sorted[targetIndex]
  const currentSort = tag.sort
  const targetSort = target.sort
  try {
    await Promise.all([
      updateTag(tag.id, {
        tagType: groupTypes[tag.group],
        tagName: tag.name,
        sortNo: targetSort,
        status: tag.status,
      }),
      updateTag(target.id, {
        tagType: groupTypes[target.group],
        tagName: target.name,
        sortNo: currentSort,
        status: target.status,
      }),
    ])
    await loadTags()
  } catch (error) {
    ElMessage.error(error?.message || '标签排序失败')
  }
}

async function requestStatusChange(tag) {
  if (tag.status === 2) {
    await changeStatus(tag, 1, false)
    return
  }

  if (tag.productCount > 0) {
    disableTarget.value = tag
    disableDialogOpen.value = true
    return
  }

  ElMessageBox.confirm('停用后该标签值将从商品筛选中移除，确认继续吗？', '停用标签值', {
    confirmButtonText: '确认停用',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await changeStatus(tag, 2, false)
    })
    .catch(() => {})
}

async function changeStatus(tag, status, confirmOffShelf) {
  try {
    await updateTag(tag.id, {
      tagType: groupTypes[tag.group],
      tagName: tag.name,
      sortNo: tag.sort,
      status,
      confirmOffShelf,
    })
    await loadTags()
    ElMessage.success(status === 1 ? '标签值已启用' : '标签值已停用')
  } catch (error) {
    ElMessage.error(error?.message || '标签状态更新失败')
  }
}

async function confirmDisable() {
  if (!disableTarget.value) return
  const target = disableTarget.value
  disableDialogOpen.value = false
  await changeStatus(target, 2, true)
  disableTarget.value = null
}

onMounted(loadTags)
</script>

<template>
  <div class="catalog-page">
    <section class="group-tabs">
      <button
        v-for="group in tagGroups"
        :key="group.key"
        type="button"
        :class="{ active: activeGroup === group.key }"
        @click="activeGroup = group.key"
      >
        {{ group.label }}
        <span>{{ groupCounts[group.key] }}</span>
      </button>
    </section>

    <section class="query-panel">
      <el-input
        v-model="query.keyword"
        clearable
        placeholder="搜索标签值"
        class="keyword-input"
        @keyup.enter="applyQuery"
      >
        <template #prefix>
          <Search :size="16" aria-hidden="true" />
        </template>
      </el-input>
      <el-select v-model="query.status" class="status-select">
        <el-option label="全部状态" value="ALL" />
        <el-option label="启用" value="1" />
        <el-option label="停用" value="2" />
      </el-select>
      <el-button type="primary" @click="applyQuery">查询</el-button>
      <el-button @click="resetQuery">重置</el-button>
      <el-button class="create-button" type="primary" @click="openCreate">
        <Plus :size="16" aria-hidden="true" />
        新增标签值
      </el-button>
    </section>

    <section class="table-panel">
      <header class="table-heading">
        <div>
          <h2>{{ activeGroupLabel }}标签</h2>
          <span>共 {{ filteredTags.length }} 条标签值</span>
        </div>
        <el-button :loading="refreshLoading" @click="refreshTable">
          <RefreshCw :size="15" aria-hidden="true" />
          刷新
        </el-button>
      </header>

      <el-table :data="filteredTags" row-key="id" stripe>
        <el-table-column prop="sort" label="排序" width="82" align="center" />
        <el-table-column prop="no" label="标签编号" min-width="130" />
        <el-table-column prop="name" label="标签值" min-width="180" />
        <el-table-column label="关联商品" width="120" align="center">
          <template #default="{ row }">{{ row.productCount }} 件</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updatedAt" label="更新时间" min-width="170" />
        <el-table-column label="排序调整" width="112" align="center">
          <template #default="{ row, $index }">
            <div class="sort-actions">
              <el-button text :disabled="$index === 0" aria-label="上移" @click="moveTag(row, -1)">
                <ArrowUp :size="15" aria-hidden="true" />
              </el-button>
              <el-button
                text
                :disabled="$index === filteredTags.length - 1"
                aria-label="下移"
                @click="moveTag(row, 1)"
              >
                <ArrowDown :size="15" aria-hidden="true" />
              </el-button>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button text type="primary" @click="openEdit(row)">
                <Pencil :size="14" aria-hidden="true" />
                编辑
              </el-button>
              <el-button
                text
                :type="row.status === 1 ? 'danger' : 'success'"
                @click="requestStatusChange(row)"
              >
                <CircleOff :size="14" aria-hidden="true" />
                {{ row.status === 1 ? '停用' : '启用' }}
              </el-button>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="没有匹配的标签值" :image-size="72" />
        </template>
      </el-table>

      <footer class="table-footer">
        <span>当前显示 {{ filteredTags.length }} 条</span>
        <el-pagination layout="prev, pager, next" :total="filteredTags.length" :page-size="10" />
      </footer>
    </section>

    <el-drawer
      v-model="drawerOpen"
      :title="editingId ? '编辑标签值' : '新增标签值'"
      size="420px"
      append-to-body
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-position="top">
        <el-form-item label="所属标签组">
          <el-input :model-value="activeGroupLabel" disabled />
        </el-form-item>
        <el-form-item label="标签值" prop="name">
          <el-input v-model="form.name" maxlength="20" show-word-limit placeholder="请输入标签值" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="999" controls-position="right" />
        </el-form-item>
        <el-form-item label="标签状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="2">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="drawerOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveTag">保存</el-button>
      </template>
    </el-drawer>

    <el-dialog v-model="disableDialogOpen" title="停用标签值并下架商品" width="440px">
      <div class="disable-dialog-copy">
        <span class="dialog-alert-icon"><CircleOff :size="20" aria-hidden="true" /></span>
        <p>
          「{{ disableTarget?.name }}」当前关联
          <strong>{{ disableTarget?.productCount }}</strong>
          个在售商品。停用标签值时会同时下架这些商品，历史订单不受影响。
        </p>
      </div>
      <template #footer>
        <el-button @click="disableDialogOpen = false">取消</el-button>
        <el-button type="danger" @click="confirmDisable">确认下架并停用</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.catalog-page {
  display: grid;
  gap: 16px;
}

.group-tabs,
.query-panel,
.table-panel {
  background: #ffffff;
  border: 1px solid var(--admin-border-base);
  border-radius: 10px;
}

.group-tabs {
  display: flex;
  gap: 4px;
  padding: 8px;
}

.group-tabs button {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 7px;
  color: var(--admin-text-regular);
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12px;
  gap: 7px;
  padding: 9px 13px;
}

.group-tabs button span {
  background: var(--admin-page-bg);
  border-radius: 999px;
  color: var(--admin-text-secondary);
  font-size: 11px;
  min-width: 20px;
  padding: 2px 6px;
  text-align: center;
}

.group-tabs button.active {
  background: var(--el-color-primary);
  color: #263238;
  font-weight: 700;
}

.group-tabs button.active span {
  background: rgba(255, 255, 255, 0.6);
  color: #263238;
}

.query-panel {
  align-items: center;
  background: transparent;
  border: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 0 0 2px;
}

.keyword-input {
  width: 260px;
}

.status-select {
  width: 150px;
}

.create-button {
  margin-left: auto;
}

.table-panel {
  min-width: 0;
  padding: 18px;
}

.table-heading {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
}

.table-heading h2 {
  font-size: 17px;
  margin: 0;
}

.table-heading span {
  color: var(--admin-text-secondary);
  display: block;
  font-size: 11px;
  margin-top: 4px;
}

.sort-actions {
  display: inline-flex;
}

.sort-actions :deep(.el-button) {
  margin-left: 2px;
  padding: 5px;
}

.row-actions {
  align-items: center;
  display: flex;
  flex-wrap: nowrap;
}

.table-footer {
  align-items: center;
  color: var(--admin-text-secondary);
  display: flex;
  font-size: 11px;
  justify-content: space-between;
  padding-top: 16px;
}

.disable-dialog-copy {
  align-items: flex-start;
  display: flex;
  gap: 12px;
}

.dialog-alert-icon {
  align-items: center;
  background: var(--el-color-danger-light-9);
  border-radius: 10px;
  color: var(--el-color-danger);
  display: flex;
  flex: 0 0 40px;
  height: 40px;
  justify-content: center;
}

.disable-dialog-copy p {
  color: var(--admin-text-regular);
  line-height: 1.7;
  margin: 0;
}
</style>
