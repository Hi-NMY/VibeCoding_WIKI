<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <div class="collection-filter">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="搜索方案名称"
            :prefix-icon="Search"
            @keyup.enter="runQuery"
          />
          <el-select v-model="query.sceneId" clearable placeholder="全部场景">
            <el-option
              v-for="scene in scenes"
              :key="scene.sceneId"
              :label="scene.sceneName"
              :value="scene.sceneId"
            />
          </el-select>
          <el-select v-model="query.status" clearable placeholder="全部状态">
            <el-option label="草稿" :value="1" />
            <el-option label="上线" :value="2" />
            <el-option label="下线" :value="3" />
          </el-select>
          <el-button type="primary" :icon="Search" :loading="loading" @click="runQuery">查询</el-button>
          <el-button :icon="RotateCcw" @click="resetFilter">重置</el-button>
        </div>
      </div>
    </section>

    <section class="admin-panel" v-loading="loading">
      <header class="admin-panel__header">
        <h2>空间搭配方案</h2>
        <div class="table-action-row__right">
          <el-button type="primary" :icon="Plus" @click="openEditor()">新增方案</el-button>
          <el-tooltip content="刷新方案" placement="bottom">
            <el-button :icon="RefreshCw" circle aria-label="刷新方案" :loading="loading" @click="loadCollections" />
          </el-tooltip>
        </div>
      </header>

      <el-empty v-if="!loading && !collections.length" description="暂无搭配方案" />
      <div v-else class="collection-grid">
        <article v-for="(item, index) in collections" :key="item.collectionId" class="collection-card">
          <div class="collection-cover">
            <img
              v-if="item.coverUrl"
              v-image-state
              :src="item.coverUrl"
              :alt="`${item.collectionName}封面`"
              loading="lazy"
            />
            <Armchair v-else :size="42" :stroke-width="1.1" />
            <span class="cover-index">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="cover-scene">{{ item.sceneName }}</span>
          </div>
          <div class="collection-body">
            <div class="collection-title-row">
              <div>
                <h3>{{ item.collectionName }}</h3>
                <p>{{ item.descriptionText || '暂无方案说明' }}</p>
              </div>
              <el-tag :type="statusTagType(item.status)" effect="plain">
                {{ statusText(item.status) }}
              </el-tag>
            </div>
            <div class="collection-meta">
              <span>{{ item.productCount }} 件家具</span>
              <span>{{ priceText(item) }}</span>
              <span>排序 {{ item.sortNo }}</span>
            </div>
            <div class="collection-actions">
              <el-button link type="primary" :icon="Pencil" @click="openEditor(item)">编辑方案</el-button>
              <el-button link :icon="Eye" @click="openPreview(item)">预览</el-button>
              <el-button link type="danger" :icon="Trash2" @click="removeCollection(item)">删除</el-button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <el-drawer
      v-model="editor.visible"
      :title="editor.form.collectionId ? '编辑搭配方案' : '新增搭配方案'"
      size="min(680px, 100%)"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="editor.form" :rules="rules" label-position="top">
        <el-form-item label="方案名称" prop="collectionName">
          <el-input v-model.trim="editor.form.collectionName" maxlength="128" show-word-limit />
        </el-form-item>
        <div class="form-two">
          <el-form-item label="所属场景" prop="sceneId">
            <el-select v-model="editor.form.sceneId" placeholder="请选择场景" @change="handleSceneChange">
              <el-option
                v-for="scene in scenes"
                :key="scene.sceneId"
                :label="scene.sceneName"
                :value="scene.sceneId"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="排序值">
            <el-input-number v-model="editor.form.sortNo" :min="0" :max="9999" controls-position="right" />
          </el-form-item>
        </div>
        <el-form-item label="方案说明">
          <el-input v-model="editor.form.descriptionText" type="textarea" :rows="3" maxlength="5000" show-word-limit />
        </el-form-item>
        <el-form-item label="方案封面">
          <div class="cover-editor">
            <div class="cover-preview">
              <img
                v-if="editor.form.coverUrl"
                v-image-state
                :src="resolveAdminImage(editor.form.coverUrl)"
                alt="方案封面预览"
                loading="lazy"
              />
              <Armchair v-else :size="28" :stroke-width="1.1" />
            </div>
            <el-upload
              action="#"
              :auto-upload="true"
              :show-file-list="false"
              :http-request="handleCoverUpload"
              accept="image/jpeg,image/png,image/webp"
            >
              <el-button :icon="UploadCloud" :loading="editor.coverUploading">上传封面</el-button>
            </el-upload>
            <el-button v-if="editor.form.coverUrl" link type="danger" @click="editor.form.coverUrl = ''">移除</el-button>
          </div>
        </el-form-item>
        <el-form-item label="关联商品">
          <el-select
            v-model="editor.selectedProductIds"
            multiple
            filterable
            :loading="editor.productsLoading"
            :disabled="!editor.form.sceneId"
            placeholder="请选择方案所属场景中的商品"
            @change="syncSelectedItems"
          >
            <el-option
              v-for="product in editor.products"
              :key="product.productId"
              :label="product.productName"
              :value="product.productId"
            />
          </el-select>
        </el-form-item>
        <el-table v-if="editor.items.length" :data="editor.items" row-key="productId" class="selected-product-table">
          <el-table-column prop="productName" label="商品" min-width="210" show-overflow-tooltip />
          <el-table-column label="推荐数量" width="130" align="center">
            <template #default="{ row }">
              <el-input-number v-model="row.recommendQuantity" :min="1" :max="99" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="排序" width="110" align="center">
            <template #default="{ row }">
              <el-input-number v-model="row.sortNo" :min="0" :max="9999" controls-position="right" />
            </template>
          </el-table-column>
        </el-table>
        <el-form-item label="方案状态" class="status-item">
          <el-radio-group v-model="editor.form.status">
            <el-radio :value="1">草稿</el-radio>
            <el-radio :value="2">上线</el-radio>
            <el-radio :value="3">下线</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editor.visible = false">取消</el-button>
        <el-button type="primary" :loading="editor.saving" @click="saveCollection">保存方案</el-button>
      </template>
    </el-drawer>

    <el-dialog v-model="preview.visible" title="前台展示预览" width="760px" align-center>
      <article v-if="preview.item" class="preview-card">
        <img
          v-if="preview.item.coverUrl"
          v-image-state
          :src="preview.item.coverUrl"
          :alt="`${preview.item.collectionName}封面`"
          loading="lazy"
        />
        <div class="preview-card__copy">
          <span>{{ preview.item.sceneName }} · {{ preview.item.productCount }} 件家具</span>
          <h3>{{ preview.item.collectionName }}</h3>
          <p>{{ preview.item.descriptionText || '暂无方案说明' }}</p>
          <strong>{{ priceText(preview.item) }}</strong>
        </div>
      </article>
      <template #footer>
        <el-button type="primary" @click="preview.visible = false">关闭预览</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  Armchair,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
} from '@lucide/vue'
import { listScenes } from '@/api/catalog/scenes'
import { listProducts } from '@/api/catalog/products'
import {
  deleteAdminSpaceCollection,
  getAdminSpaceCollectionDetail,
  listAdminSpaceCollections,
  saveAdminSpaceCollection,
  uploadSpaceCollectionImage,
} from '@/api/content/space-collections'
import { resolveAdminImage } from '@/lib/image'

const formRef = ref()
const loading = ref(false)
const scenes = ref([])
const collections = ref([])
const query = reactive({ keyword: '', sceneId: '', status: '' })
const preview = reactive({ visible: false, item: null })
const editor = reactive({
  visible: false,
  saving: false,
  coverUploading: false,
  productsLoading: false,
  products: [],
  selectedProductIds: [],
  items: [],
  form: newForm(),
})
const rules = {
  collectionName: [{ required: true, message: '请输入方案名称', trigger: 'blur' }],
  sceneId: [{ required: true, message: '请选择所属场景', trigger: 'change' }],
}

function newForm() {
  return {
    collectionId: null,
    sceneId: '',
    collectionName: '',
    coverUrl: '',
    descriptionText: '',
    sortNo: 0,
    status: 1,
  }
}

function normalizeCollection(row) {
  return { ...row, coverUrl: resolveAdminImage(row.coverUrl) }
}

function statusText(status) {
  return { 1: '草稿', 2: '上线', 3: '下线' }[status] || '未知'
}

function statusTagType(status) {
  return status === 2 ? 'success' : status === 1 ? 'warning' : 'info'
}

function priceText(item) {
  const min = Number(item.minPrice || 0)
  const max = Number(item.maxPrice || 0)
  if (!min) return '暂无报价'
  if (min === max) return `¥${min.toLocaleString('zh-CN')} 起`
  return `¥${min.toLocaleString('zh-CN')} - ¥${max.toLocaleString('zh-CN')}`
}

async function loadScenes() {
  try {
    scenes.value = (await listScenes()) || []
  } catch (error) {
    ElMessage.error(error?.message || '场景加载失败')
  }
}

async function loadCollections() {
  loading.value = true
  try {
    collections.value = (
      await listAdminSpaceCollections({
        keyword: query.keyword.trim() || undefined,
        sceneId: query.sceneId || undefined,
        status: query.status || undefined,
      })
    ).map(normalizeCollection)
  } catch (error) {
    collections.value = []
    ElMessage.error(error?.message || '搭配方案加载失败')
  } finally {
    loading.value = false
  }
}

function runQuery() {
  loadCollections()
}

function resetFilter() {
  Object.assign(query, { keyword: '', sceneId: '', status: '' })
  loadCollections()
}

async function loadSceneProducts(sceneId) {
  if (!sceneId) {
    editor.products = []
    return
  }
  editor.productsLoading = true
  try {
    const page = await listProducts({ pageNum: 1, pageSize: 100, sceneId })
    editor.products = (page.content || []).map((item) => ({
      productId: item.productId,
      productName: item.productName,
      mainImageUrl: resolveAdminImage(item.mainImageUrl),
    }))
  } catch (error) {
    editor.products = []
    ElMessage.error(error?.message || '场景商品加载失败')
  } finally {
    editor.productsLoading = false
  }
}

async function openEditor(row) {
  editor.form = newForm()
  editor.selectedProductIds = []
  editor.items = []
  editor.visible = true
  if (!row) {
    await loadSceneProducts('')
    return
  }
  try {
    const detail = await getAdminSpaceCollectionDetail(row.collectionId)
    editor.form = {
      collectionId: detail.collectionId,
      sceneId: detail.sceneId,
      collectionName: detail.collectionName,
      coverUrl: resolveAdminImage(detail.coverUrl),
      descriptionText: detail.descriptionText || '',
      sortNo: Number(detail.sortNo || 0),
      status: Number(detail.status),
    }
    editor.selectedProductIds = (detail.items || []).map((item) => item.product.productId)
    editor.items = (detail.items || []).map((item) => ({
      productId: item.product.productId,
      productName: item.product.productName,
      recommendQuantity: Number(item.recommendQuantity || 1),
      sortNo: Number(item.sortNo || 0),
    }))
    await loadSceneProducts(detail.sceneId)
  } catch (error) {
    ElMessage.error(error?.message || '方案详情加载失败')
    editor.visible = false
  }
}

function handleSceneChange(sceneId) {
  editor.selectedProductIds = []
  editor.items = []
  loadSceneProducts(sceneId)
}

function syncSelectedItems(productIds) {
  const existing = new Map(editor.items.map((item) => [item.productId, item]))
  editor.items = (productIds || []).map((productId, index) => {
    if (existing.has(productId)) return existing.get(productId)
    const product = editor.products.find((item) => item.productId === productId)
    return {
      productId,
      productName: product?.productName || `商品 ${productId}`,
      recommendQuantity: 1,
      sortNo: index * 10,
    }
  })
}

async function handleCoverUpload({ file }) {
  editor.coverUploading = true
  try {
    const result = await uploadSpaceCollectionImage(file)
    editor.form.coverUrl = resolveAdminImage(result.url)
    ElMessage.success('方案封面已上传')
  } catch (error) {
    ElMessage.error(error?.message || '封面上传失败')
  } finally {
    editor.coverUploading = false
  }
}

async function saveCollection() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  if (editor.form.status === 2 && !editor.items.length) {
    ElMessage.warning('上线方案至少需要一件关联商品')
    return
  }
  editor.saving = true
  try {
    await saveAdminSpaceCollection({
      ...editor.form,
      items: editor.items.map((item) => ({
        productId: item.productId,
        recommendQuantity: item.recommendQuantity,
        sortNo: item.sortNo,
      })),
    })
    ElMessage.success('搭配方案已保存')
    editor.visible = false
    await loadCollections()
  } catch (error) {
    ElMessage.error(error?.message || '方案保存失败')
  } finally {
    editor.saving = false
  }
}

function openPreview(item) {
  preview.item = item
  preview.visible = true
}

async function removeCollection(item) {
  try {
    await ElMessageBox.confirm(
      `确认删除搭配方案“${item.collectionName}”？`,
      '删除方案',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
    await deleteAdminSpaceCollection(item.collectionId)
    ElMessage.success('搭配方案已删除')
    await loadCollections()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error?.message || '方案删除失败')
    }
  }
}

onMounted(async () => {
  await Promise.all([loadScenes(), loadCollections()])
})
</script>

<style scoped>
.collection-filter {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 170px 150px auto auto;
  gap: 10px;
}

.collection-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  padding: 16px;
}

.collection-card {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  min-width: 0;
  overflow: hidden;
  border-radius: 7px;
  background: #f7f2ed;
}

.collection-cover {
  position: relative;
  display: grid;
  min-height: 194px;
  place-items: center;
  overflow: hidden;
  color: #fbf8f4;
  background: #7a563d;
}

.collection-cover img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.collection-cover::after {
  position: absolute;
  inset: 0;
  background: rgb(45 35 24 / 12%);
  content: "";
}

.cover-index,
.cover-scene {
  position: absolute;
  z-index: 2;
  padding: 3px 7px;
  border: 1px solid rgb(251 248 244 / 30%);
  border-radius: 4px;
  font-size: 11px;
}

.cover-index { top: 12px; left: 12px; }
.cover-scene { right: 12px; bottom: 12px; }

.collection-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 18px;
}

.collection-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.collection-title-row h3 {
  color: #2d2318;
  font-size: 16px;
  font-weight: 620;
}

.collection-title-row p {
  display: -webkit-box;
  margin-top: 7px;
  overflow: hidden;
  color: #6f6257;
  font-size: 12px;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.collection-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 7px 14px;
  margin-top: auto;
  padding-top: 16px;
  color: #6f6257;
  font-size: 11px;
}

.collection-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid #e8dfd6;
  margin-top: 12px;
}

.form-two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.cover-editor {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
}

.cover-preview {
  display: grid;
  width: 150px;
  height: 92px;
  place-items: center;
  overflow: hidden;
  color: #7a563d;
  background: #f0ebe6;
  border-radius: 6px;
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.selected-product-table {
  width: 100%;
  margin-bottom: 18px;
}

.status-item {
  margin-top: 18px;
}

.preview-card {
  overflow: hidden;
  border-radius: 8px;
  background: #f7f2ed;
}

.preview-card > img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

.preview-card__copy {
  padding: 18px 20px 20px;
}

.preview-card__copy > span {
  color: #7a6d62;
  font-size: 11px;
}

.preview-card__copy h3 {
  margin-top: 7px;
  color: #2d2318;
  font-size: 20px;
  font-weight: 620;
}

.preview-card__copy p {
  margin-top: 7px;
  color: #6f6257;
  font-size: 13px;
  line-height: 1.7;
}

.preview-card__copy strong {
  display: block;
  margin-top: 12px;
  color: #7a563d;
  font-size: 16px;
  font-weight: 600;
}

@media (max-width: 1180px) {
  .collection-grid { grid-template-columns: 1fr; }
}

@media (max-width: 720px) {
  .collection-filter,
  .collection-card,
  .form-two {
    grid-template-columns: 1fr;
  }

  .collection-cover { min-height: 150px; }
  .collection-grid { padding: 12px; }
  .cover-editor { align-items: flex-start; flex-direction: column; }
}
</style>
