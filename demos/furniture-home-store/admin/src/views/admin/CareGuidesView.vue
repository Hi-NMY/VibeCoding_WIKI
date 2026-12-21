<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <div class="guide-filter">
          <el-input
            v-model.trim="query.keyword"
            clearable
            placeholder="搜索文章标题或摘要"
            :prefix-icon="Search"
            @keyup.enter="runQuery"
          />
          <el-select v-model="query.status" clearable placeholder="全部状态">
            <el-option label="草稿" :value="1" />
            <el-option label="已发布" :value="2" />
            <el-option label="已下架" :value="3" />
          </el-select>
          <el-select v-model="query.materialId" clearable filterable placeholder="全部材质">
            <el-option v-for="item in materials" :key="item.itemId" :label="item.name" :value="item.itemId" />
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
        <h2>养护知识</h2>
        <div class="table-action-row__right">
          <el-button type="primary" :icon="Plus" @click="router.push('/admin/care-guides/new/edit')">新增文章</el-button>
          <el-tooltip content="刷新文章" placement="bottom">
            <el-button :icon="RefreshCw" circle aria-label="刷新文章" :loading="loading" @click="loadArticles" />
          </el-tooltip>
        </div>
      </header>
      <div class="table-wrap">
        <el-table v-loading="loading" :data="articles" row-key="articleId">
          <el-table-column label="文章" min-width="300">
            <template #default="{ row }">
              <div class="guide-cell">
                <span class="guide-thumb">
                  <img
                    v-if="row.coverUrl"
                    v-image-state
                    :src="row.coverUrl"
                    alt=""
                    loading="lazy"
                  />
                  <BookOpen v-else :size="19" />
                </span>
                <div>
                  <strong>{{ row.title }}</strong>
                  <small>{{ row.summaryText || '暂无摘要' }}</small>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="材质" min-width="160">
            <template #default="{ row }">
              <el-tag
                v-for="item in row.materialNames"
                :key="item"
                class="guide-tag"
                effect="plain"
                size="small"
              >
                {{ item }}
              </el-tag>
              <span v-if="!row.materialNames?.length" class="muted-text">未关联</span>
            </template>
          </el-table-column>
          <el-table-column label="内容分类" min-width="160">
            <template #default="{ row }">
              <el-tag
                v-for="item in row.categoryNames"
                :key="item"
                class="guide-tag"
                effect="plain"
                size="small"
                type="info"
              >
                {{ item }}
              </el-tag>
              <span v-if="!row.categoryNames?.length" class="muted-text">未关联</span>
            </template>
          </el-table-column>
          <el-table-column prop="sortNo" label="排序" width="78" align="center" />
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="plain">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="publishAt" label="发布时间" min-width="166" />
          <el-table-column label="操作" width="220" :fixed="isMobile ? false : 'right'">
            <template #default="{ row }">
              <div class="inline-actions">
                <el-button link type="primary" :icon="Pencil" @click="router.push(`/admin/care-guides/${row.articleId}/edit`)">编辑</el-button>
                <el-button link :type="row.status === 2 ? 'danger' : 'success'" @click="toggleStatus(row)">
                  {{ row.status === 2 ? '下架' : '发布' }}
                </el-button>
                <el-button link type="danger" :icon="Trash2" @click="removeArticle(row)">删除</el-button>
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
          @current-change="loadArticles"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useWindowSize } from '@vueuse/core'
import {
  BookOpen,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from '@lucide/vue'
import { listCategories } from '@/api/catalog/categories'
import { listMaterials } from '@/api/catalog/attributes'
import {
  deleteAdminCareArticle,
  getAdminCareArticleDetail,
  listAdminCareArticles,
  saveAdminCareArticle,
} from '@/api/content/care-articles'
import { resolveAdminImage } from '@/lib/image'

const router = useRouter()
const { width: windowWidth } = useWindowSize()
const isMobile = computed(() => windowWidth.value < 900)
const loading = ref(false)
const articles = ref([])
const materials = ref([])
const categories = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const query = reactive({
  keyword: '',
  status: '',
  materialId: '',
  categoryId: '',
})

function flattenLeafCategories(items) {
  return (items || []).flatMap((root) => root.children || [])
}

function normalizeArticle(row) {
  return { ...row, coverUrl: resolveAdminImage(row.coverUrl) }
}

function statusText(status) {
  return { 1: '草稿', 2: '已发布', 3: '已下架' }[status] || '未知'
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

async function loadArticles() {
  loading.value = true
  try {
    const result = await listAdminCareArticles({
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
      materialId: query.materialId || undefined,
      categoryId: query.categoryId || undefined,
    })
    articles.value = (result.content || []).map(normalizeArticle)
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    articles.value = []
    total.value = 0
    ElMessage.error(error?.message || '养护文章加载失败')
  } finally {
    loading.value = false
  }
}

function runQuery() {
  pageNum.value = 1
  loadArticles()
}

function resetFilter() {
  Object.assign(query, { keyword: '', status: '', materialId: '', categoryId: '' })
  runQuery()
}

function detailPayload(detail, status) {
  return {
    articleId: detail.articleId,
    title: detail.title,
    coverUrl: detail.coverUrl,
    summaryText: detail.summaryText,
    contentText: detail.contentText,
    sortNo: detail.sortNo,
    publishAt: detail.publishAt,
    status,
    images: detail.images || [],
    materialIds: detail.materialIds || [],
    categoryIds: detail.categoryIds || [],
  }
}

async function toggleStatus(row) {
  try {
    const detail = await getAdminCareArticleDetail(row.articleId)
    const nextStatus = row.status === 2 ? 3 : 2
    await saveAdminCareArticle(detailPayload(detail, nextStatus))
    ElMessage.success(nextStatus === 2 ? '文章已发布' : '文章已下架')
    await loadArticles()
  } catch (error) {
    ElMessage.error(error?.message || '文章状态更新失败')
  }
}

async function removeArticle(row) {
  try {
    await ElMessageBox.confirm(
      `确认删除养护文章“${row.title}”？`,
      '删除文章',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
    await deleteAdminCareArticle(row.articleId)
    ElMessage.success('养护文章已删除')
    await loadArticles()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error?.message || '文章删除失败')
    }
  }
}

onMounted(async () => {
  await Promise.all([loadOptions(), loadArticles()])
})
</script>

<style scoped>
.guide-filter {
  display: grid;
  grid-template-columns: minmax(230px, 1fr) 140px 150px 170px auto auto;
  gap: 10px;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.guide-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.guide-thumb {
  display: inline-grid;
  flex: 0 0 58px;
  width: 58px;
  height: 42px;
  place-items: center;
  overflow: hidden;
  color: #7a563d;
  background: #f0ebe6;
  border-radius: 6px;
}

.guide-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.guide-cell div {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.guide-cell strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.guide-cell small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.guide-tag + .guide-tag {
  margin-left: 5px;
}

@media (max-width: 1280px) {
  .guide-filter { grid-template-columns: repeat(3, minmax(180px, 1fr)); }
}

@media (max-width: 720px) {
  .guide-filter { grid-template-columns: 1fr; }
}
</style>
