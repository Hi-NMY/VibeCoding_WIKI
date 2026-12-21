<template>
  <div class="page-stack">
    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>风格与材质</h2>
        <el-button type="primary" :icon="Plus" @click="openEditor">新增{{ activeTab === 'style' ? '风格' : '材质' }}</el-button>
      </header>
      <div class="admin-panel__body">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="主风格" name="style">
            <el-table v-loading="loading" :data="styles" row-key="id">
              <el-table-column prop="name" label="风格名称" min-width="210" />
              <el-table-column prop="productCount" label="关联商品" width="112" align="right" />
              <el-table-column prop="sortNo" label="排序" width="90" align="center" />
              <el-table-column label="状态" width="100">
                <template #default="{ row }"><el-switch v-model="row.status" :active-value="1" :inactive-value="2" @change="changeStatus(row)" /></template>
              </el-table-column>
              <el-table-column prop="updatedAt" label="更新时间" min-width="156" />
              <el-table-column label="操作" width="100" fixed="right">
                <template #default="{ row }">
                  <div class="inline-actions">
                    <el-button link type="primary" :icon="Pencil" @click="openEditor(row)">编辑</el-button>
                    <el-button link type="danger" :disabled="row.productCount > 0" @click="removeItem(row)">删除</el-button>
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="标准材质" name="material">
            <el-table v-loading="loading" :data="materials" row-key="id">
              <el-table-column prop="name" label="材质名称" min-width="210" />
              <el-table-column prop="productCount" label="关联商品" width="112" align="right" />
              <el-table-column prop="sortNo" label="排序" width="90" align="center" />
              <el-table-column label="状态" width="100">
                <template #default="{ row }"><el-switch v-model="row.status" :active-value="1" :inactive-value="2" @change="changeStatus(row)" /></template>
              </el-table-column>
              <el-table-column prop="updatedAt" label="更新时间" min-width="156" />
              <el-table-column label="操作" width="100" fixed="right">
                <template #default="{ row }">
                  <div class="inline-actions">
                    <el-button link type="primary" :icon="Pencil" @click="openEditor(row)">编辑</el-button>
                    <el-button link type="danger" :disabled="row.productCount > 0" @click="removeItem(row)">删除</el-button>
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </section>

    <el-dialog v-model="editor.visible" :title="`${editor.form.id ? '编辑' : '新增'}${activeTab === 'style' ? '风格' : '材质'}`" width="460px" align-center>
      <el-form ref="formRef" :model="editor.form" :rules="rules" label-position="top">
        <el-form-item :label="activeTab === 'style' ? '风格名称' : '材质名称'" prop="name">
          <el-input v-model.trim="editor.form.name" maxlength="64" />
        </el-form-item>
        <el-form-item label="排序值"><el-input-number v-model="editor.form.sortNo" :min="0" controls-position="right" /></el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="editor.form.status"><el-radio :value="1">启用</el-radio><el-radio :value="2">停用</el-radio></el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editor.visible = false">取消</el-button>
        <el-button type="primary" @click="saveItem">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { Pencil, Plus } from '@lucide/vue'
import {
  deleteMaterial,
  deleteStyle,
  listMaterials,
  listStyles,
  saveMaterial,
  saveStyle,
} from '@/api/catalog/attributes'

const activeTab = ref('style')
const formRef = ref()
const loading = ref(false)
const editor = reactive({ visible: false, form: {} })
const rules = { name: [{ required: true, message: '请输入名称', trigger: 'blur' }] }
const styles = ref([])
const materials = ref([])

function normalizeItem(row) {
  return {
    id: row.itemId,
    name: row.name,
    sortNo: row.sortNo,
    status: row.status,
    productCount: Number(row.productCount || 0),
    updatedAt: row.updatedAt || row.createdAt || '',
  }
}

async function loadItems() {
  loading.value = true
  try {
    const [styleResult, materialResult] = await Promise.all([
      listStyles(),
      listMaterials(),
    ])
    styles.value = styleResult.map(normalizeItem)
    materials.value = materialResult.map(normalizeItem)
  } catch (error) {
    ElMessage.error(error?.message || '风格与材质加载失败')
  } finally {
    loading.value = false
  }
}

function openEditor(row) {
  editor.form = row ? { ...row } : { id: null, name: '', sortNo: 0, status: 1 }
  editor.visible = true
}

async function saveItem() {
  try { await formRef.value?.validate() } catch { return }
  try {
    const action = activeTab.value === 'style' ? saveStyle : saveMaterial
    await action({
      itemId: editor.form.id || null,
      name: editor.form.name,
      sortNo: editor.form.sortNo,
      status: editor.form.status,
    })
    editor.visible = false
    ElMessage.success('字典项已保存')
    await loadItems()
  } catch (error) {
    ElMessage.error(error?.message || '字典项保存失败')
  }
}

async function changeStatus(row) {
  const nextStatus = row.status
  try {
    const action = activeTab.value === 'style' ? saveStyle : saveMaterial
    await action({
      itemId: row.id,
      name: row.name,
      sortNo: row.sortNo,
      status: nextStatus,
    })
    ElMessage.success(nextStatus === 1 ? '已启用' : '已停用')
  } catch (error) {
    row.status = nextStatus === 1 ? 2 : 1
    ElMessage.error(error?.message || '状态更新失败')
  }
}

async function removeItem(row) {
  const isStyle = activeTab.value === 'style'
  try {
    await ElMessageBox.confirm(
      `确认删除“${row.name}”吗？`,
      isStyle ? '删除风格' : '删除材质',
      {
        type: 'warning',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
      },
    )
    await (isStyle ? deleteStyle(row.id) : deleteMaterial(row.id))
    ElMessage.success('字典项已删除')
    await loadItems()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error?.message || '字典项删除失败')
    }
  }
}

onMounted(loadItems)
</script>
