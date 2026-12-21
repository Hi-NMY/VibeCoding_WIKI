<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <div class="diagnosis-filter">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="搜索问题标题或适用分类"
            :prefix-icon="Search"
            @keyup.enter="runQuery"
          />
          <el-select v-model="query.status" clearable placeholder="全部状态">
            <el-option label="启用" :value="1" />
            <el-option label="停用" :value="2" />
          </el-select>
          <el-select v-model="query.categoryId" clearable filterable placeholder="全部末级分类">
            <el-option v-for="item in categories" :key="item.categoryId" :label="item.categoryName" :value="item.categoryId" />
          </el-select>
          <el-button type="primary" :icon="Search" :loading="loading" @click="runQuery">查询</el-button>
          <el-button :icon="RotateCcw" @click="resetFilter">重置</el-button>
        </div>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>售后诊断</h2>
        <div class="table-action-row__right">
          <el-button type="primary" :icon="Plus" @click="openEditor()">新增问题</el-button>
          <el-tooltip content="刷新诊断问题" placement="bottom">
            <el-button :icon="RefreshCw" circle aria-label="刷新诊断问题" :loading="loading" @click="loadIssues" />
          </el-tooltip>
        </div>
      </header>
      <div class="table-wrap">
        <el-table v-loading="loading" :data="issues" row-key="issueId">
          <el-table-column prop="issueName" label="问题标题" min-width="220" show-overflow-tooltip />
          <el-table-column label="适用分类" min-width="220">
            <template #default="{ row }">
              <el-tag
                v-for="item in row.categoryNames"
                :key="item"
                class="category-tag"
                effect="plain"
                size="small"
              >
                {{ item }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="stepCount" label="步骤数" width="86" align="center" />
          <el-table-column prop="sortNo" label="排序" width="80" align="center" />
          <el-table-column label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status"
                :active-value="1"
                :inactive-value="2"
                :loading="row.statusUpdating"
                @change="(value) => changeIssueStatus(row, value)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="166" />
          <el-table-column label="操作" width="150" :fixed="isMobile ? false : 'right'">
            <template #default="{ row }">
              <div class="inline-actions">
                <el-button link type="primary" :icon="Pencil" @click="openEditor(row)">编辑步骤</el-button>
                <el-button link type="danger" :icon="Trash2" @click="removeIssue(row)">删除</el-button>
              </div>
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
          @current-change="loadIssues"
        />
      </div>
    </section>

    <el-drawer
      v-model="editor.visible"
      :title="editor.form.issueId ? '编辑诊断问题' : '新增诊断问题'"
      size="min(680px, 100%)"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" v-loading="editor.loading" :model="editor.form" :rules="rules" label-position="top">
        <el-form-item label="问题标题" prop="issueName">
          <el-input v-model.trim="editor.form.issueName" maxlength="128" show-word-limit />
        </el-form-item>
        <el-form-item label="问题说明">
          <el-input v-model="editor.form.descriptionText" type="textarea" :rows="2" maxlength="500" show-word-limit />
        </el-form-item>
        <div class="form-two">
          <el-form-item label="适用分类" prop="categoryIds">
            <el-select v-model="editor.form.categoryIds" multiple filterable placeholder="请选择末级分类">
              <el-option v-for="item in categories" :key="item.categoryId" :label="item.categoryName" :value="item.categoryId" />
            </el-select>
          </el-form-item>
          <el-form-item label="排序值">
            <el-input-number v-model="editor.form.sortNo" :min="0" :max="9999" controls-position="right" />
          </el-form-item>
        </div>
        <el-form-item label="诊断步骤" prop="steps">
          <div class="step-list">
            <article v-for="(step, index) in editor.form.steps" :key="step.stepId || `new-${index}`" class="step-card">
              <header>
                <span class="step-index">{{ index + 1 }}</span>
                <strong>步骤 {{ index + 1 }}</strong>
                <div class="step-actions">
                  <el-tooltip content="上移" placement="top">
                    <el-button :icon="ArrowUp" circle text :disabled="index === 0" aria-label="上移步骤" @click="moveStep(index, -1)" />
                  </el-tooltip>
                  <el-tooltip content="下移" placement="top">
                    <el-button :icon="ArrowDown" circle text :disabled="index === editor.form.steps.length - 1" aria-label="下移步骤" @click="moveStep(index, 1)" />
                  </el-tooltip>
                  <el-button :icon="Trash2" circle text type="danger" aria-label="删除步骤" @click="removeStep(index)" />
                </div>
              </header>
              <el-form-item label="步骤标题">
                <el-input v-model.trim="step.stepTitle" maxlength="128" />
              </el-form-item>
              <el-form-item label="步骤说明">
                <el-input v-model="step.stepContent" type="textarea" :rows="2" maxlength="10000" show-word-limit />
              </el-form-item>
              <div class="step-settings">
                <el-form-item label="步骤图片">
                  <div class="step-image-row">
                    <div class="step-image-preview">
                      <img
                        v-if="step.imageUrl"
                        v-image-state
                        :src="resolveAdminImage(step.imageUrl)"
                        alt="诊断步骤图片"
                        loading="lazy"
                      />
                      <ImagePlus v-else :size="22" :stroke-width="1.2" />
                    </div>
                    <el-upload
                      action="#"
                      :auto-upload="true"
                      :show-file-list="false"
                      :http-request="(options) => handleStepImageUpload(options, step)"
                      accept="image/jpeg,image/png,image/webp"
                    >
                      <el-button :icon="UploadCloud" :loading="step.uploading">上传图片</el-button>
                    </el-upload>
                    <el-button v-if="step.imageUrl" link type="danger" @click="step.imageUrl = ''">移除</el-button>
                  </div>
                </el-form-item>
                <el-form-item label="排序与状态">
                  <div class="step-status-row">
                    <el-input-number v-model="step.sortNo" :min="0" :max="9999" controls-position="right" />
                    <el-select v-model="step.status">
                      <el-option label="启用" :value="1" />
                      <el-option label="停用" :value="2" />
                    </el-select>
                  </div>
                </el-form-item>
              </div>
            </article>
            <el-button plain :icon="Plus" @click="addStep">添加步骤</el-button>
          </div>
        </el-form-item>
        <el-form-item label="启用状态" class="status-item">
          <el-radio-group v-model="editor.form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="2">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editor.visible = false">取消</el-button>
        <el-button type="primary" :loading="editor.saving" @click="saveIssue">保存问题与步骤</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useWindowSize } from '@vueuse/core'
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
} from '@lucide/vue'
import { listCategories } from '@/api/catalog/categories'
import {
  deleteAdminDiagnosisIssue,
  getAdminDiagnosisIssueDetail,
  listAdminDiagnosisIssues,
  saveAdminDiagnosisIssue,
  uploadDiagnosisImage,
} from '@/api/content/diagnoses'
import { resolveAdminImage } from '@/lib/image'

const formRef = ref()
const { width: windowWidth } = useWindowSize()
const isMobile = computed(() => windowWidth.value < 900)
const loading = ref(false)
const issues = ref([])
const categories = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const query = reactive({ keyword: '', status: '', categoryId: '' })
const editor = reactive({
  visible: false,
  loading: false,
  saving: false,
  form: newForm(),
})
const rules = {
  issueName: [{ required: true, message: '请输入问题标题', trigger: 'blur' }],
  categoryIds: [{ type: 'array', required: true, message: '请选择适用分类', trigger: 'change' }],
  steps: [
    {
      validator: (_, value, callback) => {
        if (!Array.isArray(value) || !value.length) callback(new Error('至少添加一个诊断步骤'))
        else callback()
      },
      trigger: 'change',
    },
  ],
}

function newStep(index = 0) {
  return {
    stepId: null,
    stepTitle: '',
    stepContent: '',
    imageUrl: '',
    sortNo: index * 10,
    status: 1,
    uploading: false,
  }
}

function newForm() {
  return {
    issueId: null,
    issueName: '',
    descriptionText: '',
    sortNo: 0,
    status: 1,
    categoryIds: [],
    steps: [newStep()],
  }
}

function flattenLeafCategories(items) {
  return (items || []).flatMap((root) => root.children || [])
}

function normalizeIssue(row) {
  return { ...row, categoryNames: row.categoryNames || [], statusUpdating: false }
}

async function loadCategories() {
  try {
    categories.value = flattenLeafCategories(await listCategories())
  } catch (error) {
    categories.value = []
    ElMessage.error(error?.message || '分类加载失败')
  }
}

async function loadIssues() {
  loading.value = true
  try {
    const result = await listAdminDiagnosisIssues({
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
      categoryId: query.categoryId || undefined,
    })
    issues.value = (result.content || []).map(normalizeIssue)
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    issues.value = []
    total.value = 0
    ElMessage.error(error?.message || '诊断问题加载失败')
  } finally {
    loading.value = false
  }
}

function runQuery() {
  pageNum.value = 1
  loadIssues()
}

function resetFilter() {
  Object.assign(query, { keyword: '', status: '', categoryId: '' })
  runQuery()
}

async function openEditor(row) {
  editor.form = newForm()
  editor.visible = true
  if (!row) return
  editor.loading = true
  try {
    const detail = await getAdminDiagnosisIssueDetail(row.issueId)
    editor.form = {
      issueId: detail.issueId,
      issueName: detail.issueName,
      descriptionText: detail.descriptionText || '',
      sortNo: Number(detail.sortNo || 0),
      status: Number(detail.status),
      categoryIds: (detail.categoryIds || []).map(String),
      steps: (detail.steps || []).map((step, index) => ({
        stepId: step.stepId,
        stepTitle: step.stepTitle,
        stepContent: step.stepContent,
        imageUrl: resolveAdminImage(step.imageUrl),
        sortNo: Number(step.sortNo ?? index * 10),
        status: Number(step.status),
        uploading: false,
      })),
    }
  } catch (error) {
    ElMessage.error(error?.message || '诊断问题详情加载失败')
    editor.visible = false
  } finally {
    editor.loading = false
  }
}

function addStep() {
  editor.form.steps.push(newStep(editor.form.steps.length))
}

function removeStep(index) {
  if (editor.form.steps.length <= 1) {
    ElMessage.warning('至少保留一个诊断步骤')
    return
  }
  editor.form.steps.splice(index, 1)
}

function moveStep(index, offset) {
  const target = index + offset
  if (target < 0 || target >= editor.form.steps.length) return
  const [step] = editor.form.steps.splice(index, 1)
  editor.form.steps.splice(target, 0, step)
  editor.form.steps.forEach((item, itemIndex) => {
    item.sortNo = itemIndex * 10
  })
}

async function handleStepImageUpload({ file }, step) {
  step.uploading = true
  try {
    const result = await uploadDiagnosisImage(file)
    step.imageUrl = resolveAdminImage(result.url)
    ElMessage.success('步骤图片已上传')
  } catch (error) {
    ElMessage.error(error?.message || '步骤图片上传失败')
  } finally {
    step.uploading = false
  }
}

function issuePayload(form, status = form.status) {
  return {
    issueId: form.issueId,
    issueName: form.issueName,
    descriptionText: form.descriptionText,
    sortNo: form.sortNo,
    status,
    categoryIds: form.categoryIds,
    steps: form.steps.map((step) => ({
      stepId: step.stepId,
      stepTitle: step.stepTitle,
      stepContent: step.stepContent,
      imageUrl: step.imageUrl,
      sortNo: step.sortNo,
      status: step.status,
    })),
  }
}

async function saveIssue() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  editor.saving = true
  try {
    await saveAdminDiagnosisIssue(issuePayload(editor.form))
    ElMessage.success('诊断问题已保存')
    editor.visible = false
    await loadIssues()
  } catch (error) {
    ElMessage.error(error?.message || '诊断问题保存失败')
  } finally {
    editor.saving = false
  }
}

async function changeIssueStatus(row, nextStatus) {
  row.statusUpdating = true
  try {
    const detail = await getAdminDiagnosisIssueDetail(row.issueId)
    await saveAdminDiagnosisIssue(issuePayload({
      ...detail,
      categoryIds: detail.categoryIds || [],
      steps: detail.steps || [],
    }, nextStatus))
    row.status = nextStatus
    ElMessage.success(nextStatus === 1 ? '诊断问题已启用' : '诊断问题已停用')
  } catch (error) {
    ElMessage.error(error?.message || '诊断状态更新失败')
  } finally {
    row.statusUpdating = false
  }
}

async function removeIssue(row) {
  try {
    await ElMessageBox.confirm(
      `确认删除诊断问题“${row.issueName}”？`,
      '删除诊断问题',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
    await deleteAdminDiagnosisIssue(row.issueId)
    ElMessage.success('诊断问题已删除')
    await loadIssues()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error?.message || '诊断问题删除失败')
    }
  }
}

onMounted(async () => {
  await Promise.all([loadCategories(), loadIssues()])
})
</script>

<style scoped>
.diagnosis-filter {
  display: grid;
  grid-template-columns: minmax(240px, 1fr) 140px 180px auto auto;
  gap: 10px;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.category-tag + .category-tag {
  margin-left: 4px;
}

.form-two {
  display: grid;
  grid-template-columns: 1fr 150px;
  gap: 14px;
}

.step-list {
  display: grid;
  gap: 12px;
  width: 100%;
}

.step-card {
  padding: 14px;
  background: #f7f2ed;
  border: 1px solid #e8dfd6;
  border-radius: 7px;
}

.step-card > header {
  display: flex;
  gap: 9px;
  align-items: center;
  margin-bottom: 14px;
}

.step-card > header strong {
  color: #2d2318;
  font-size: 12px;
}

.step-index {
  display: inline-grid;
  width: 24px;
  height: 24px;
  place-items: center;
  color: #fbf8f4;
  background: #7a563d;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 600;
}

.step-actions {
  display: flex;
  gap: 2px;
  margin-left: auto;
}

.step-settings {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 170px;
  gap: 14px;
}

.step-image-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.step-image-preview {
  display: grid;
  flex: 0 0 74px;
  width: 74px;
  height: 54px;
  place-items: center;
  overflow: hidden;
  color: #7a563d;
  background: #efe8e1;
  border-radius: 6px;
}

.step-image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.step-status-row {
  display: grid;
  gap: 8px;
}

.status-item {
  margin-top: 18px;
}

@media (max-width: 900px) {
  .step-settings { grid-template-columns: 1fr; }
}

@media (max-width: 720px) {
  .diagnosis-filter,
  .form-two {
    grid-template-columns: 1fr;
  }
}
</style>
