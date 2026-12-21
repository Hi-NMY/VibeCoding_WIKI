<template>
  <div class="page-stack">
    <section class="admin-panel">
      <header class="admin-panel__header">
        <div class="heading-actions">
          <h2>商品分类</h2>
          <span class="muted-text">最多两级，商品只能关联末级分类</span>
        </div>
        <el-button type="primary" :icon="Plus" @click="openEditor(null, 1)">新增一级分类</el-button>
      </header>
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="categories"
          row-key="id"
          default-expand-all
          :tree-props="{ children: 'children' }"
        >
          <el-table-column prop="name" label="分类名称" min-width="230">
            <template #default="{ row }">
              <span class="category-name">
                <FolderTree :size="16" />
                {{ row.name }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="level" label="层级" width="88">
            <template #default="{ row }">{{ row.level === 1 ? '一级' : '二级' }}</template>
          </el-table-column>
          <el-table-column prop="productCount" label="关联商品" width="108" align="right" />
          <el-table-column prop="sortNo" label="排序" width="84" align="center" />
          <el-table-column prop="status" label="状态" width="96">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="plain">{{ row.status === 1 ? '上线' : '下线' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="154" />
          <el-table-column label="操作" width="250" fixed="right">
            <template #default="{ row }">
              <div class="inline-actions">
                <el-button link type="primary" :icon="Pencil" @click="openEditor(row, row.level)">编辑</el-button>
                <el-button v-if="row.level === 1" link type="primary" :icon="Plus" @click="openEditor(null, 2, row)">新增子级</el-button>
                <el-button
                  link
                  type="danger"
                  :disabled="row.productCount > 0 || row.children?.length"
                  @click="removeCategory(row)"
                >
                  删除
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </section>

    <el-drawer v-model="editor.visible" :title="editor.form.id ? '编辑分类' : `新增${editor.form.level === 1 ? '一级' : '二级'}分类`" size="480px">
      <el-form ref="formRef" :model="editor.form" :rules="rules" label-position="top">
        <el-form-item v-if="editor.form.level === 2" label="上级分类" prop="parentId">
          <el-select v-model="editor.form.parentId" placeholder="请选择一级分类">
            <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="分类名称" prop="name"><el-input v-model.trim="editor.form.name" maxlength="64" /></el-form-item>
        <el-form-item label="排序值"><el-input-number v-model="editor.form.sortNo" :min="0" controls-position="right" /></el-form-item>
        <el-form-item label="上线状态">
          <el-radio-group v-model="editor.form.status"><el-radio :value="1">上线</el-radio><el-radio :value="2">下线</el-radio></el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editor.visible = false">取消</el-button>
        <el-button type="primary" @click="saveCategory">保存分类</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { FolderTree, Pencil, Plus } from '@lucide/vue'
import {
  deleteCategory,
  listCategories,
  saveCategory as saveCategoryApi,
} from '@/api/catalog/categories'

const formRef = ref()
const loading = ref(false)
const editor = reactive({ visible: false, form: {} })
const rules = { name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }] }
const categories = ref([])

function normalizeCategory(row, parentId = null) {
  return {
    id: row.categoryId,
    name: row.categoryName,
    level: row.categoryLevel,
    parentId: row.parentId || parentId,
    productCount: Number(row.productCount || 0),
    sortNo: row.sortNo,
    status: row.status,
    updatedAt: row.updatedAt || row.createdAt || '',
    children: (row.children || []).map((child) => normalizeCategory(child, row.categoryId)),
  }
}

async function loadCategories() {
  loading.value = true
  try {
    const result = await listCategories()
    categories.value = result.map((row) => normalizeCategory(row))
  } catch (error) {
    ElMessage.error(error?.message || '分类列表加载失败')
  } finally {
    loading.value = false
  }
}

function openEditor(row, level, parent) {
  editor.form = row
    ? { ...row }
    : { id: null, name: '', level, parentId: parent?.id || 0, sortNo: 0, status: 1, productCount: 0 }
  editor.visible = true
}

async function saveCategory() {
  try { await formRef.value?.validate() } catch { return }
  try {
    await saveCategoryApi({
      categoryId: editor.form.id || null,
      parentId: editor.form.level === 2 ? editor.form.parentId : 0,
      categoryName: editor.form.name,
      sortNo: editor.form.sortNo,
      status: editor.form.status,
    })
    editor.visible = false
    ElMessage.success('分类已保存')
    await loadCategories()
  } catch (error) {
    ElMessage.error(error?.message || '分类保存失败')
  }
}

async function removeCategory(row) {
  try {
    await ElMessageBox.confirm(`确认删除分类“${row.name}”吗？`, '删除分类', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
    })
    await deleteCategory(row.id)
    ElMessage.success('分类已删除')
    await loadCategories()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error?.message || '分类删除失败')
    }
  }
}

onMounted(loadCategories)
</script>

<style scoped>
.heading-actions {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.category-name {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #2d2318;
  font-size: 12px;
}

.category-name svg {
  color: #7a563d;
}

@media (max-width: 560px) {
  .heading-actions {
    align-items: flex-start;
    flex-direction: column;
    gap: 3px;
  }
}
</style>
