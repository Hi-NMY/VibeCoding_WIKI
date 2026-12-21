<template>
  <div class="page-stack care-guide-edit">
    <div class="page-toolbar">
      <div class="edit-context">
        <span>{{ isNew ? '新建养护文章' : `文章编号 ${route.params.articleId}` }}</span>
        <el-tag :type="statusTagType(form.status)" effect="plain">{{ statusText }}</el-tag>
      </div>
      <div class="page-toolbar__actions">
        <el-button :icon="ArrowLeft" @click="router.push('/admin/care-guides')">返回列表</el-button>
        <el-button type="primary" :loading="saving" @click="saveArticle">保存文章</el-button>
      </div>
    </div>

    <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-position="top" class="guide-edit-form">
      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>文章内容</h2>
          <span class="muted-text">纯文本正文，不解析 HTML</span>
        </header>
        <div class="admin-panel__body">
          <el-form-item label="文章标题" prop="title">
            <el-input v-model.trim="form.title" maxlength="128" show-word-limit />
          </el-form-item>
          <el-form-item label="摘要">
            <el-input v-model="form.summaryText" type="textarea" :rows="2" maxlength="500" show-word-limit />
          </el-form-item>
          <el-form-item label="正文" prop="contentText">
            <el-input v-model="form.contentText" type="textarea" :rows="10" maxlength="6000" show-word-limit />
          </el-form-item>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>发布设置</h2>
        </header>
        <div class="admin-panel__body">
          <div class="form-two">
            <el-form-item label="关联材质">
              <el-select v-model="form.materialIds" multiple filterable placeholder="可关联多个材质">
                <el-option v-for="item in materials" :key="item.itemId" :label="item.name" :value="item.itemId" />
              </el-select>
            </el-form-item>
            <el-form-item label="关联分类">
              <el-select v-model="form.categoryIds" multiple filterable placeholder="可关联多个末级分类">
                <el-option v-for="item in categories" :key="item.categoryId" :label="item.categoryName" :value="item.categoryId" />
              </el-select>
            </el-form-item>
          </div>
          <div class="form-three">
            <el-form-item label="排序值">
              <el-input-number v-model="form.sortNo" :min="0" :max="9999" controls-position="right" />
            </el-form-item>
            <el-form-item label="发布时间">
              <el-date-picker
                v-model="form.publishAt"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                format="YYYY-MM-DD HH:mm:ss"
                placeholder="发布时默认当前时间"
                style="width: 100%"
              />
            </el-form-item>
            <el-form-item label="发布状态">
              <el-select v-model="form.status">
                <el-option label="草稿" :value="1" />
                <el-option label="已发布" :value="2" />
                <el-option label="已下架" :value="3" />
              </el-select>
            </el-form-item>
          </div>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>封面与独立图片</h2>
          <span class="muted-text">支持 JPG、PNG、WebP，单张不超过 5 MB</span>
        </header>
        <div class="admin-panel__body">
          <div class="upload-section">
            <div>
              <p class="upload-label">文章封面</p>
              <div class="guide-cover-preview">
                <img
                  v-if="form.coverUrl"
                  v-image-state
                  :src="resolveAdminImage(form.coverUrl)"
                  alt="文章封面预览"
                  loading="lazy"
                />
                <ImagePlus v-else :size="28" :stroke-width="1.2" />
              </div>
              <div class="upload-actions">
                <el-upload
                  action="#"
                  :auto-upload="true"
                  :show-file-list="false"
                  :http-request="handleCoverUpload"
                  accept="image/jpeg,image/png,image/webp"
                >
                  <el-button :icon="UploadCloud" :loading="coverUploading">上传封面</el-button>
                </el-upload>
                <el-button v-if="form.coverUrl" link type="danger" @click="form.coverUrl = ''">移除</el-button>
              </div>
            </div>

            <div>
              <p class="upload-label">正文独立图片</p>
              <div class="article-image-list">
                <article v-for="(image, index) in form.images" :key="`${image.imageUrl}-${index}`" class="article-image-card">
                  <div class="article-image-preview">
                    <img
                      v-image-state
                      :src="resolveAdminImage(image.imageUrl)"
                      :alt="`正文图片 ${index + 1}`"
                      loading="lazy"
                    />
                    <button
                      type="button"
                      class="article-image-remove"
                      aria-label="删除正文图片"
                      @click="removeArticleImage(index)"
                    >
                      <Trash2 :size="15" />
                    </button>
                  </div>
                  <div class="article-image-meta">
                    <strong>图片 {{ index + 1 }}</strong>
                    <label class="article-image-sort">
                      <span>展示顺序</span>
                      <small>数字越小越靠前</small>
                      <el-input-number
                        v-model="image.sortNo"
                        :min="0"
                        :max="9999"
                        :step="10"
                        size="small"
                        controls-position="right"
                      />
                    </label>
                  </div>
                </article>
                <div class="article-image-upload-wrap">
                  <el-upload
                    class="article-image-upload"
                    action="#"
                    multiple
                    :auto-upload="true"
                    :show-file-list="false"
                    :http-request="handleArticleImageUpload"
                    accept="image/jpeg,image/png,image/webp"
                  >
                    <button class="image-upload-slot" type="button" :disabled="imageUploading">
                      <ImagePlus :size="22" />
                      <span>{{ imageUploading ? '上传中' : '添加正文图片' }}</span>
                    </button>
                  </el-upload>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </el-form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ImagePlus, Trash2, UploadCloud } from '@lucide/vue'
import { listCategories } from '@/api/catalog/categories'
import { listMaterials } from '@/api/catalog/attributes'
import {
  getAdminCareArticleDetail,
  saveAdminCareArticle,
  uploadCareArticleImage,
} from '@/api/content/care-articles'
import { resolveAdminImage } from '@/lib/image'

const route = useRoute()
const router = useRouter()
const formRef = ref()
const loading = ref(false)
const saving = ref(false)
const coverUploading = ref(false)
const imageUploading = ref(false)
const materials = ref([])
const categories = ref([])
const isNew = computed(() => route.params.articleId === 'new')
const form = reactive(newForm())
const rules = {
  title: [{ required: true, message: '请输入文章标题', trigger: 'blur' }],
  contentText: [{ required: true, message: '请输入文章正文', trigger: 'blur' }],
}
const statusText = computed(() => ({ 1: '草稿', 2: '已发布', 3: '已下架' }[form.status]))

function newForm() {
  return {
    articleId: null,
    title: '',
    coverUrl: '',
    summaryText: '',
    contentText: '',
    sortNo: 0,
    publishAt: '',
    status: 1,
    materialIds: [],
    categoryIds: [],
    images: [],
  }
}

function flattenLeafCategories(items) {
  return (items || []).flatMap((root) => root.children || [])
}

function statusTagType(status) {
  return status === 2 ? 'success' : status === 1 ? 'warning' : 'info'
}

async function loadOptions() {
  const [materialResult, categoryResult] = await Promise.allSettled([
    listMaterials(),
    listCategories(),
  ])
  materials.value = materialResult.status === 'fulfilled' ? materialResult.value : []
  categories.value = categoryResult.status === 'fulfilled'
    ? flattenLeafCategories(categoryResult.value)
    : []
}

async function loadArticle(articleId) {
  if (articleId === 'new') {
    Object.assign(form, newForm())
    return
  }
  loading.value = true
  try {
    const detail = await getAdminCareArticleDetail(articleId)
    Object.assign(form, {
      articleId: detail.articleId,
      title: detail.title,
      coverUrl: resolveAdminImage(detail.coverUrl),
      summaryText: detail.summaryText || '',
      contentText: detail.contentText,
      sortNo: Number(detail.sortNo || 0),
      publishAt: detail.publishAt || '',
      status: Number(detail.status),
      materialIds: (detail.materialIds || []).map(String),
      categoryIds: (detail.categoryIds || []).map(String),
      images: (detail.images || []).map((image) => ({
        imageUrl: resolveAdminImage(image.imageUrl),
        sortNo: Number(image.sortNo || 0),
      })),
    })
  } catch (error) {
    ElMessage.error(error?.message || '文章详情加载失败')
    router.push('/admin/care-guides')
  } finally {
    loading.value = false
  }
}

async function handleCoverUpload({ file }) {
  coverUploading.value = true
  try {
    const result = await uploadCareArticleImage(file)
    form.coverUrl = resolveAdminImage(result.url)
    ElMessage.success('文章封面已上传')
  } catch (error) {
    ElMessage.error(error?.message || '封面上传失败')
  } finally {
    coverUploading.value = false
  }
}

async function handleArticleImageUpload({ file }) {
  imageUploading.value = true
  try {
    const result = await uploadCareArticleImage(file)
    form.images.push({
      imageUrl: resolveAdminImage(result.url),
      sortNo: form.images.length * 10,
    })
    ElMessage.success('正文图片已上传')
  } catch (error) {
    ElMessage.error(error?.message || '正文图片上传失败')
  } finally {
    imageUploading.value = false
  }
}

function removeArticleImage(index) {
  form.images.splice(index, 1)
}

async function saveArticle() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    const detail = await saveAdminCareArticle({
      ...form,
      images: form.images.map((image) => ({
        imageUrl: image.imageUrl,
        sortNo: image.sortNo,
      })),
    })
    form.articleId = detail.articleId
    ElMessage.success('养护文章已保存')
    if (isNew.value) {
      router.replace(`/admin/care-guides/${detail.articleId}/edit`)
    }
  } catch (error) {
    ElMessage.error(error?.message || '文章保存失败')
  } finally {
    saving.value = false
  }
}

watch(
  () => route.params.articleId,
  loadArticle,
  { immediate: true },
)

onMounted(loadOptions)
</script>

<style scoped>
.edit-context {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #665a50;
  font-size: 12px;
}

.guide-edit-form {
  display: grid;
  gap: 16px;
  width: 100%;
  min-width: 0;
}

.form-two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-three {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 14px;
}

.upload-section {
  display: grid;
  grid-template-columns: minmax(240px, 0.38fr) minmax(0, 0.62fr);
  gap: 28px;
}

.upload-label {
  margin-bottom: 10px;
  color: #5d5147;
  font-size: 12px;
  font-weight: 600;
}

.guide-cover-preview {
  display: grid;
  width: min(360px, 100%);
  aspect-ratio: 16 / 9;
  place-items: center;
  overflow: hidden;
  color: #7a563d;
  background: #f0ebe6;
  border-radius: 7px;
}

.guide-cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-actions {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 12px;
}

.article-image-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 12px;
  align-items: stretch;
}

.article-image-card {
  display: grid;
  grid-template-columns: minmax(150px, 1.15fr) minmax(120px, 0.85fr);
  gap: 12px;
  min-height: 142px;
  padding: 8px;
  background: #f7f2ed;
  border-radius: 7px;
}

.article-image-preview {
  position: relative;
  min-width: 0;
  min-height: 126px;
  overflow: hidden;
  background: #e9e2db;
  border-radius: 5px;
}

.article-image-preview img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 126px;
  object-fit: cover;
}

.article-image-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  color: #fbf8f4;
  background: rgb(156 57 54 / 88%);
  border: 0;
  border-radius: 50%;
  cursor: pointer;
}

.article-image-meta {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  padding: 2px 0;
}

.article-image-meta > strong {
  color: #574b40;
  font-size: 12px;
  font-weight: 600;
}

.article-image-sort {
  display: grid;
  gap: 4px;
}

.article-image-sort > span {
  color: #5d5147;
  font-size: 11px;
  font-weight: 600;
}

.article-image-sort > small {
  color: #8a7d72;
  font-size: 10px;
  line-height: 1.35;
}

.article-image-sort :deep(.el-input-number) {
  width: 100%;
}

.article-image-upload-wrap {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 142px;
  height: 100%;
}

.article-image-upload-wrap :deep(.el-upload) {
  display: block;
  width: 100%;
  height: 100%;
}

.image-upload-slot {
  display: grid;
  width: 100%;
  height: 100%;
  min-height: 142px;
  place-items: center;
  align-content: center;
  gap: 7px;
  color: #7a563d;
  background: #f7f2ed;
  border: 1px dashed #cfc3b8;
  border-radius: 7px;
  font: inherit;
  cursor: pointer;
}

.image-upload-slot span {
  color: #574b40;
  font-size: 12px;
}

@media (max-width: 900px) {
  .upload-section { grid-template-columns: 1fr; }
}

@media (max-width: 720px) {
  .form-two,
  .form-three,
  .article-image-list {
    grid-template-columns: 1fr;
  }
}
</style>
