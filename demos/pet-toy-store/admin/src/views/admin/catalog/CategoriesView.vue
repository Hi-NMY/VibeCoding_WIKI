<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  CircleOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from '@lucide/vue'
import {
  createCategory,
  getCategories,
  updateCategory,
} from '@/api/catalog/categories'

const categories = ref([])

const query = reactive({
  keyword: '',
  status: 'ALL',
})

const appliedQuery = reactive({
  keyword: '',
  status: 'ALL',
})

const filteredCategories = computed(() =>
  [...categories.value].sort((left, right) => left.sort - right.sort),
)

const drawerOpen = ref(false)
const editingId = ref('')
const formRef = ref()
const saving = ref(false)
const refreshLoading = ref(false)
const disableTarget = ref(null)
const disableDialogOpen = ref(false)

const form = reactive({
  name: '',
  sort: 1,
  status: 1,
})

const formRules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 2, max: 20, message: '分类名称应为 2 至 20 个字符', trigger: 'blur' },
  ],
  sort: [{ required: true, message: '请输入排序值', trigger: 'change' }],
  status: [{ required: true, message: '请选择分类状态', trigger: 'change' }],
}

async function loadCategories() {
  try {
    const list = await getCategories({
      keyword: appliedQuery.keyword.trim() || undefined,
      status: appliedQuery.status === 'ALL' ? undefined : Number(appliedQuery.status),
    })
    categories.value = list.map((item) => ({
      id: item.id,
      no: item.categoryNo,
      name: item.categoryName,
      sort: item.sortNo,
      productCount: item.productCount,
      status: item.status,
      updatedAt: item.updatedAt,
    }))
  } catch (error) {
    ElMessage.error(error?.message || '分类加载失败')
  }
}

function applyQuery() {
  appliedQuery.keyword = query.keyword
  appliedQuery.status = query.status
  loadCategories()
}

function resetQuery() {
  query.keyword = ''
  query.status = 'ALL'
  applyQuery()
}

async function refreshTable() {
  refreshLoading.value = true
  try {
    await loadCategories()
    ElMessage.success('分类列表已刷新')
  } finally {
    refreshLoading.value = false
  }
}

function openCreate() {
  editingId.value = ''
  Object.assign(form, {
    name: '',
    sort: Math.max(0, ...categories.value.map((item) => item.sort)) + 1,
    status: 1,
  })
  drawerOpen.value = true
}

function openEdit(category) {
  editingId.value = category.id
  Object.assign(form, {
    name: category.name,
    sort: category.sort,
    status: category.status,
  })
  drawerOpen.value = true
}

async function saveCategory() {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      categoryName: form.name.trim(),
      sortNo: Number(form.sort),
      status: form.status,
    }
    if (editingId.value) {
      await updateCategory(editingId.value, payload)
      ElMessage.success('分类已更新')
    } else {
      await createCategory(payload)
      ElMessage.success('分类已创建')
    }
    drawerOpen.value = false
    await loadCategories()
  } catch (error) {
    ElMessage.error(error?.message || '分类保存失败')
  } finally {
    saving.value = false
  }
}

async function moveCategory(category, direction) {
  const sorted = [...categories.value].sort((left, right) => left.sort - right.sort)
  const index = sorted.findIndex((item) => item.id === category.id)
  const targetIndex = index + direction
  if (targetIndex < 0 || targetIndex >= sorted.length) return
  const current = sorted[index]
  const target = sorted[targetIndex]
  const currentSort = current.sort
  const targetSort = target.sort
  try {
    await Promise.all([
      updateCategory(current.id, {
        categoryName: current.name,
        sortNo: targetSort,
        status: current.status,
      }),
      updateCategory(target.id, {
        categoryName: target.name,
        sortNo: currentSort,
        status: target.status,
      }),
    ])
    await loadCategories()
  } catch (error) {
    ElMessage.error(error?.message || '排序调整失败')
  }
}

async function requestStatusChange(category) {
  if (category.status === 2) {
    await changeStatus(category, 1, false)
    return
  }

  if (category.productCount > 0) {
    disableTarget.value = category
    disableDialogOpen.value = true
    return
  }

  ElMessageBox.confirm('停用后该分类将从商品筛选中移除，确认继续吗？', '停用分类', {
    confirmButtonText: '确认停用',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await changeStatus(category, 2, false)
    })
    .catch(() => {})
}

async function changeStatus(category, status, confirmOffShelf) {
  try {
    await updateCategory(category.id, {
      categoryName: category.name,
      sortNo: category.sort,
      status,
      confirmOffShelf,
    })
    await loadCategories()
    ElMessage.success(status === 1 ? '分类已启用' : '分类已停用')
  } catch (error) {
    ElMessage.error(error?.message || '分类状态更新失败')
  }
}

async function confirmDisable() {
  if (!disableTarget.value) return
  const target = disableTarget.value
  disableDialogOpen.value = false
  await changeStatus(target, 2, true)
  disableTarget.value = null
}

onMounted(loadCategories)
</script>

<template>
  <div class="catalog-page">
    <section class="query-panel">
      <el-input
        v-model="query.keyword"
        clearable
        placeholder="搜索分类名称"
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
        新增分类
      </el-button>
    </section>

    <section class="table-panel">
      <header class="table-heading">
        <div>
          <h2>一级分类</h2>
          <span>共 {{ filteredCategories.length }} 条分类记录</span>
        </div>
        <el-button :loading="refreshLoading" @click="refreshTable">
          <RefreshCw :size="15" aria-hidden="true" />
          刷新
        </el-button>
      </header>

      <el-table :data="filteredCategories" row-key="id" stripe>
        <el-table-column prop="sort" label="排序" width="82" align="center" />
        <el-table-column prop="no" label="分类编号" min-width="130" />
        <el-table-column prop="name" label="分类名称" min-width="180" />
        <el-table-column label="关联商品" width="120" align="center">
          <template #default="{ row }">
            <span>{{ row.productCount }} 件</span>
          </template>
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
              <el-button
                text
                :disabled="$index === 0"
                aria-label="上移"
                @click="moveCategory(row, -1)"
              >
                <ArrowUp :size="15" aria-hidden="true" />
              </el-button>
              <el-button
                text
                :disabled="$index === filteredCategories.length - 1"
                aria-label="下移"
                @click="moveCategory(row, 1)"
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
          <el-empty description="没有匹配的分类" :image-size="72" />
        </template>
      </el-table>

      <footer class="table-footer">
        <span>当前显示 {{ filteredCategories.length }} 条</span>
        <el-pagination layout="prev, pager, next" :total="filteredCategories.length" :page-size="10" />
      </footer>
    </section>

    <el-drawer
      v-model="drawerOpen"
      :title="editingId ? '编辑分类' : '新增分类'"
      size="420px"
      append-to-body
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-position="top">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" maxlength="20" show-word-limit placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="999" controls-position="right" />
        </el-form-item>
        <el-form-item label="分类状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="2">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="drawerOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveCategory">保存</el-button>
      </template>
    </el-drawer>

    <el-dialog v-model="disableDialogOpen" title="停用分类并下架商品" width="440px">
      <div class="disable-dialog-copy">
        <span class="dialog-alert-icon"><CircleOff :size="20" aria-hidden="true" /></span>
        <p>
          「{{ disableTarget?.name }}」当前关联
          <strong>{{ disableTarget?.productCount }}</strong>
          个在售商品。停用分类时会同时下架这些商品，历史订单不受影响。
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

.query-panel,
.table-panel {
  background: #ffffff;
  border: 1px solid var(--admin-border-base);
  border-radius: 10px;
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
