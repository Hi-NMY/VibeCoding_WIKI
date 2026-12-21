<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <el-form :model="query" label-position="top" @submit.prevent="runQuery">
          <div class="product-query-grid">
            <el-form-item label="商品名称">
              <el-input
                v-model.trim="query.keyword"
                clearable
                placeholder="请输入商品名称"
                :prefix-icon="Search"
                @keyup.enter="runQuery"
              />
            </el-form-item>
            <el-form-item label="分类">
              <el-select v-model="query.categoryId" clearable filterable placeholder="全部末级分类">
                <el-option
                  v-for="item in categoryOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="主风格">
              <el-select v-model="query.styleId" clearable placeholder="全部风格">
                <el-option
                  v-for="item in styleOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="商品状态">
              <el-select v-model="query.status" clearable placeholder="全部状态">
                <el-option label="上架" :value="2" />
                <el-option label="下架" :value="3" />
                <el-option label="草稿" :value="1" />
              </el-select>
            </el-form-item>
            <el-form-item label="库存状态">
              <el-select v-model="query.stockState" clearable placeholder="全部库存">
                <el-option label="有可售库存" value="normal" />
                <el-option label="低库存" value="warning" />
                <el-option label="全部售罄" value="soldout" />
              </el-select>
            </el-form-item>
            <div class="query-actions">
              <el-button type="primary" :icon="Search" :loading="loading" @click="runQuery">
                查询
              </el-button>
              <el-button :icon="RotateCcw" @click="resetFilter">重置</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>商品管理</h2>
        <div class="table-action-row__right">
          <el-button type="primary" :icon="Plus" @click="router.push('/admin/products/new/edit')">
            新增商品
          </el-button>
          <el-button :disabled="!selectedRows.length" @click="openBatchDialog">
            批量操作
          </el-button>
          <el-tooltip content="刷新商品列表" placement="bottom">
            <el-button
              :icon="RefreshCw"
              circle
              aria-label="刷新商品列表"
              :loading="loading"
              @click="loadProducts"
            />
          </el-tooltip>
        </div>
      </header>
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="products"
          row-key="productId"
          @selection-change="selectedRows = $event"
        >
          <el-table-column type="selection" width="46" />
          <el-table-column label="商品" min-width="280">
            <template #default="{ row }">
              <div class="product-cell">
                <span class="product-thumb">
                  <img
                    v-if="row.mainImageUrl"
                    v-image-state
                    :src="row.mainImageUrl"
                    alt=""
                    loading="lazy"
                  />
                  <Package v-else :size="20" />
                </span>
                <div>
                  <strong>{{ row.productName }}</strong>
                  <small>{{ row.subtitle || `${row.skuCount || 0} 个 SKU` }}</small>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="categoryName" label="末级分类" min-width="138" show-overflow-tooltip />
          <el-table-column prop="styleName" label="主风格" min-width="124" show-overflow-tooltip />
          <el-table-column label="售价区间" min-width="156" align="right">
            <template #default="{ row }">{{ priceRange(row) }}</template>
          </el-table-column>
          <el-table-column label="可售库存" width="110" align="right">
            <template #default="{ row }">
              <span
                :class="{
                  'stock-warning': row.availableStock > 0 && row.availableStock <= 5,
                  'stock-empty': row.availableStock <= 0,
                }"
              >
                {{ row.availableStock }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="商品状态" width="108" align="center">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="plain">
                {{ statusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="172" />
          <el-table-column label="操作" width="126" fixed="right" align="center">
            <template #default="{ row }">
              <el-button
                link
                type="primary"
                :icon="Pencil"
                class="nowrap-action"
                @click="router.push(`/admin/products/${row.productId}/edit`)"
              >
                编辑商品
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="table-pagination">
        <el-pagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          background
          layout="total, prev, pager, next"
          :total="total"
          @current-change="loadProducts"
        />
      </div>
    </section>

    <el-dialog
      v-model="batchDialog.visible"
      title="批量操作"
      width="480px"
      align-center
      :close-on-click-modal="false"
    >
      <p class="batch-summary">已选择 <strong>{{ selectedRows.length }}</strong> 件商品</p>
      <el-form label-position="top">
        <el-form-item label="操作类型">
          <el-select v-model="batchDialog.action" placeholder="请选择操作">
            <el-option label="批量上架" value="ON_SHELF" />
            <el-option label="批量下架" value="OFF_SHELF" />
            <el-option label="批量设置 SKU 可售" value="SKU_ON_SALE" />
            <el-option label="批量设置 SKU 停售" value="SKU_OFF_SALE" />
          </el-select>
        </el-form-item>
        <div class="batch-note">
          <Info :size="15" />
          上架要求至少一个可售 SKU 且可用库存大于 0；不支持批量修改价格或库存。
        </div>
      </el-form>
      <el-alert
        v-if="batchDialog.failures.length"
        type="warning"
        :closable="false"
        show-icon
        :title="`${batchDialog.failures.length} 件商品操作失败`"
        class="batch-result"
      >
        <p v-for="failure in batchDialog.failures" :key="failure.productId">
          {{ failure.productId }}：{{ failure.reason }}
        </p>
      </el-alert>
      <template #footer>
        <el-button @click="batchDialog.visible = false">关闭</el-button>
        <el-button type="primary" :loading="batchDialog.submitting" @click="runBatch">
          执行操作
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Info,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from '@lucide/vue'
import { listCategories } from '@/api/catalog/categories'
import { listStyles } from '@/api/catalog/attributes'
import {
  listProducts,
  updateProductBatchStatus,
} from '@/api/catalog/products'
import { resolveAdminImage } from '@/lib/image'

const router = useRouter()
const loading = ref(false)
const products = ref([])
const selectedRows = ref([])
const categoryOptions = ref([])
const styleOptions = ref([])
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)
const query = reactive({
  keyword: '',
  categoryId: '',
  styleId: '',
  status: '',
  stockState: '',
})
const batchDialog = reactive({
  visible: false,
  submitting: false,
  action: '',
  failures: [],
})

function flattenLeafCategories(items) {
  return items.flatMap((item) => item.children || [])
}

function normalizeProduct(row) {
  return {
    ...row,
    mainImageUrl: resolveAdminImage(row.mainImageUrl),
  }
}

async function loadOptions() {
  try {
    const [categories, styles] = await Promise.all([listCategories(), listStyles()])
    categoryOptions.value = flattenLeafCategories(categories).map((item) => ({
      id: item.categoryId,
      name: item.categoryName,
    }))
    styleOptions.value = styles.map((item) => ({ id: item.itemId, name: item.name }))
  } catch (error) {
    ElMessage.error(error?.message || '商品筛选选项加载失败')
  }
}

async function loadProducts() {
  loading.value = true
  try {
    const result = await listProducts({
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      keyword: query.keyword.trim() || undefined,
      categoryId: query.categoryId || undefined,
      styleIds: query.styleId ? [query.styleId] : undefined,
      status: query.status || undefined,
      stockState: query.stockState || undefined,
    })
    products.value = (result.content || []).map(normalizeProduct)
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    products.value = []
    total.value = 0
    ElMessage.error(error?.message || '商品列表加载失败')
  } finally {
    loading.value = false
  }
}

function runQuery() {
  pageNum.value = 1
  loadProducts()
}

function resetFilter() {
  Object.assign(query, {
    keyword: '',
    categoryId: '',
    styleId: '',
    status: '',
    stockState: '',
  })
  runQuery()
}

function priceRange(row) {
  const min = Number(row.minPrice || 0)
  const max = Number(row.maxPrice || 0)
  if (min === max) return formatPrice(min)
  return `${formatPrice(min)} - ${formatPrice(max)}`
}

function formatPrice(value) {
  return `¥${Number(value).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function statusText(status) {
  return { 1: '草稿', 2: '上架', 3: '下架' }[status] || '未知'
}

function statusTagType(status) {
  return status === 2 ? 'success' : status === 3 ? 'info' : 'warning'
}

function openBatchDialog() {
  batchDialog.action = ''
  batchDialog.failures = []
  batchDialog.visible = true
}

async function runBatch() {
  if (!batchDialog.action || !selectedRows.value.length) {
    ElMessage.warning('请选择商品和批量操作类型')
    return
  }
  batchDialog.submitting = true
  batchDialog.failures = []
  try {
    const result = await updateProductBatchStatus(
      selectedRows.value.map((row) => row.productId),
      batchDialog.action,
    )
    batchDialog.failures = result.failures || []
    ElMessage.success(`成功 ${result.successCount} 件，失败 ${result.failureCount} 件`)
    await loadProducts()
  } catch (error) {
    ElMessage.error(error?.message || '批量操作失败')
  } finally {
    batchDialog.submitting = false
  }
}

onMounted(async () => {
  await loadOptions()
  await loadProducts()
})
</script>

<style scoped>
.product-query-grid {
  display: grid;
  grid-template-columns: minmax(210px, 1.3fr) repeat(4, minmax(140px, 0.8fr)) auto;
  gap: 12px;
  align-items: end;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.product-cell {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.product-thumb {
  display: inline-grid;
  place-items: center;
  flex: 0 0 46px;
  width: 46px;
  height: 38px;
  overflow: hidden;
  border-radius: 6px;
  color: #fbf8f4;
  background: #7a563d;
}

.product-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-cell > div {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.product-cell strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-cell small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nowrap-action {
  white-space: nowrap;
}

.stock-warning {
  color: #846100;
  font-weight: 600;
}

.stock-empty {
  color: #9c3936;
  font-weight: 600;
}

.batch-summary {
  margin-bottom: 18px;
  color: #5d5147;
  font-size: 14px;
}

.batch-summary strong {
  color: #7a563d;
}

.batch-note {
  display: flex;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 7px;
  color: #6f6257;
  background: #f4f0ec;
  font-size: 12px;
  line-height: 1.6;
}

.batch-result {
  margin-top: 14px;
}

.batch-result p {
  margin: 4px 0 0;
  font-size: 12px;
}

@media (max-width: 1280px) {
  .product-query-grid {
    grid-template-columns: repeat(3, minmax(180px, 1fr));
  }
}

@media (max-width: 720px) {
  .product-query-grid {
    grid-template-columns: 1fr;
  }
}
</style>
