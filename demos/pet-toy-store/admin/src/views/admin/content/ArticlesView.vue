<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ImagePlus, Pencil, Plus, RefreshCw, Search } from '@lucide/vue'
import {
  createArticle,
  getAdminArticle,
  getAdminArticles,
  updateArticle,
  updateArticleStatus,
} from '@/api/content/articles'
import { uploadArticleImage } from '@/api/files'

const records = ref([])
const loading = ref(false)
const saving = ref(false)
const dialogOpen = ref(false)
const editingId = ref('')
const formRef = ref()
const query = reactive({ keyword: '', status: 'ALL' })
const applied = reactive({ keyword: '', status: 'ALL' })
const form = reactive(createEmptyForm())

const rules = {
  categoryName: [{ required: true, message: '请输入文章分类', trigger: 'blur' }],
  title: [{ required: true, message: '请输入文章标题', trigger: 'blur' }],
  excerpt: [{ required: true, message: '请输入文章摘要', trigger: 'blur' }],
  bodyText: [{ required: true, message: '请输入文章正文', trigger: 'blur' }],
  authorName: [{ required: true, message: '请输入作者名称', trigger: 'blur' }],
  readTime: [{ required: true, message: '请输入阅读时间', trigger: 'blur' }],
}

function createEmptyForm() {
  return {
    categoryName: '',
    title: '',
    excerpt: '',
    bodyText: '',
    tipsText: '',
    imageUrl: '',
    authorName: '毛球研究所编辑部',
    readTime: '4 分钟',
    featured: false,
    sortNo: 0,
    status: 1,
  }
}

async function loadArticles() {
  loading.value = true
  try {
    records.value =
      (await getAdminArticles({
        keyword: applied.keyword.trim() || undefined,
        status: applied.status === 'ALL' ? undefined : Number(applied.status),
      })) || []
  } catch (error) {
    ElMessage.error(error?.message || '文章加载失败')
  } finally {
    loading.value = false
  }
}

function applyQuery() {
  applied.keyword = query.keyword
  applied.status = query.status
  loadArticles()
}

function resetQuery() {
  query.keyword = ''
  query.status = 'ALL'
  applyQuery()
}

function openCreate() {
  editingId.value = ''
  Object.assign(form, createEmptyForm())
  formRef.value?.clearValidate()
  dialogOpen.value = true
}

async function openEdit(record) {
  try {
    const article = await getAdminArticle(record.id)
    editingId.value = article.id
    Object.assign(form, {
      categoryName: article.categoryName,
      title: article.title,
      excerpt: article.excerpt,
      bodyText: (article.body || []).join('\n\n'),
      tipsText: (article.tips || []).join('\n'),
      imageUrl: article.imageUrl || '',
      authorName: article.authorName,
      readTime: article.readTime,
      featured: Boolean(article.featured),
      sortNo: article.sortNo,
      status: article.status,
    })
    formRef.value?.clearValidate()
    dialogOpen.value = true
  } catch (error) {
    ElMessage.error(error?.message || '文章详情加载失败')
  }
}

async function saveArticle() {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  const payload = {
    categoryName: form.categoryName.trim(),
    title: form.title.trim(),
    excerpt: form.excerpt.trim(),
    body: form.bodyText
      .split(/\n\s*\n/)
      .map((item) => item.trim())
      .filter(Boolean),
    tips: form.tipsText
      .split(/\n/)
      .map((item) => item.trim())
      .filter(Boolean),
    imageUrl: form.imageUrl || null,
    authorName: form.authorName.trim(),
    readTime: form.readTime.trim(),
    featured: form.featured,
    sortNo: Number(form.sortNo || 0),
    status: form.status,
  }
  try {
    if (editingId.value) await updateArticle(editingId.value, payload)
    else await createArticle(payload)
    ElMessage.success(editingId.value ? '文章已更新' : '文章已创建')
    dialogOpen.value = false
    await loadArticles()
  } catch (error) {
    ElMessage.error(error?.message || '文章保存失败')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(record) {
  const nextStatus = Number(record.status) === 1 ? 2 : 1
  try {
    await updateArticleStatus(record.id, nextStatus)
    ElMessage.success(nextStatus === 1 ? '文章已发布' : '文章已下架')
    await loadArticles()
  } catch (error) {
    ElMessage.error(error?.message || '文章状态更新失败')
  }
}

async function uploadCover({ file }) {
  try {
    const result = await uploadArticleImage(file)
    form.imageUrl = result.url
    ElMessage.success('文章封面已上传')
  } catch (error) {
    ElMessage.error(error?.message || '文章封面上传失败')
    throw error
  }
}

onMounted(loadArticles)
</script>

<template>
  <div class="admin-page">
    <section class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        clearable
        class="keyword-input"
        placeholder="搜索文章标题、分类或摘要"
        @keyup.enter="applyQuery"
      >
        <template #prefix><Search :size="16" aria-hidden="true" /></template>
      </el-input>
      <el-select v-model="query.status" class="status-select">
        <el-option label="全部状态" value="ALL" />
        <el-option label="已发布" value="1" />
        <el-option label="已下架" value="2" />
      </el-select>
      <el-button type="primary" @click="applyQuery">查询</el-button>
      <el-button @click="resetQuery">重置</el-button>
      <el-button type="primary" @click="openCreate">
        <Plus :size="15" aria-hidden="true" />
        新增文章
      </el-button>
    </section>

    <section class="admin-panel">
      <header class="admin-panel-head">
        <div>
          <h2>知识文章</h2>
          <span>共 {{ records.length }} 篇文章</span>
        </div>
        <el-button :loading="loading" @click="loadArticles">
          <RefreshCw :size="15" aria-hidden="true" />
          刷新
        </el-button>
      </header>
      <el-table v-loading="loading" :data="records" stripe row-key="id">
        <el-table-column label="文章" min-width="340">
          <template #default="{ row }">
            <div class="article-cell">
              <img v-if="row.imageUrl" :src="row.imageUrl" alt="" />
              <span v-else class="article-placeholder"><ImagePlus :size="18" /></span>
              <span>
                <strong>{{ row.title }}</strong>
                <small>{{ row.categoryName }} · {{ row.authorName }}</small>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="readTime" label="阅读时间" width="110" />
        <el-table-column label="推荐" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.featured" type="warning">重点</el-tag>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column prop="sortNo" label="排序" width="80" align="center" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'">
              {{ Number(row.status) === 1 ? '已发布' : '已下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updatedAt" label="更新时间" width="180" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click="openEdit(row)">
              <Pencil :size="14" />
              编辑
            </el-button>
            <el-button text :type="Number(row.status) === 1 ? 'danger' : 'success'" @click="toggleStatus(row)">
              {{ Number(row.status) === 1 ? '下架' : '发布' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </section>

    <el-dialog
      v-model="dialogOpen"
      :title="editingId ? '编辑知识文章' : '新增知识文章'"
      width="760px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <div class="form-grid">
          <el-form-item label="文章标题" prop="title" class="span-full">
            <el-input v-model="form.title" maxlength="128" show-word-limit />
          </el-form-item>
          <el-form-item label="分类" prop="categoryName">
            <el-input v-model="form.categoryName" maxlength="64" />
          </el-form-item>
          <el-form-item label="作者" prop="authorName">
            <el-input v-model="form.authorName" maxlength="64" />
          </el-form-item>
          <el-form-item label="阅读时间" prop="readTime">
            <el-input v-model="form.readTime" maxlength="32" />
          </el-form-item>
          <el-form-item label="排序">
            <el-input-number v-model="form.sortNo" :min="0" />
          </el-form-item>
          <el-form-item label="摘要" prop="excerpt" class="span-full">
            <el-input v-model="form.excerpt" type="textarea" :rows="2" maxlength="500" show-word-limit />
          </el-form-item>
          <el-form-item label="正文（空行分段）" prop="bodyText" class="span-full">
            <el-input v-model="form.bodyText" type="textarea" :rows="8" />
          </el-form-item>
          <el-form-item label="阅读提示（每行一条）" class="span-full">
            <el-input v-model="form.tipsText" type="textarea" :rows="3" />
          </el-form-item>
          <el-form-item label="封面图片" class="span-full">
            <div class="cover-upload">
              <img v-if="form.imageUrl" :src="form.imageUrl" alt="文章封面" />
              <el-upload :show-file-list="false" :http-request="uploadCover" accept="image/*">
                <el-button><ImagePlus :size="15" /> 上传封面</el-button>
              </el-upload>
            </div>
          </el-form-item>
          <el-form-item label="重点文章">
            <el-switch v-model="form.featured" />
          </el-form-item>
          <el-form-item label="发布状态">
            <el-radio-group v-model="form.status">
              <el-radio :value="1">发布</el-radio>
              <el-radio :value="2">下架</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="dialogOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveArticle">保存文章</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.keyword-input {
  width: 320px;
}

.status-select {
  width: 130px;
}

.article-cell {
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
}

.article-cell img,
.article-placeholder {
  border-radius: 8px;
  flex: 0 0 52px;
  height: 46px;
  object-fit: cover;
  width: 52px;
}

.article-placeholder {
  align-items: center;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary-dark-2);
  display: flex;
  justify-content: center;
}

.article-cell strong,
.article-cell small {
  display: block;
}

.article-cell strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-cell small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 4px;
}

.form-grid {
  display: grid;
  gap: 0 18px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.span-full {
  grid-column: 1 / -1;
}

.cover-upload {
  align-items: center;
  display: flex;
  gap: 12px;
}

.cover-upload img {
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  height: 76px;
  object-fit: cover;
  width: 135px;
}
</style>
