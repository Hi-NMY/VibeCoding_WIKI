<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <el-form :model="query" label-position="top" @submit.prevent="applyFilter">
          <div class="review-query-grid">
            <el-form-item label="评价内容或商品">
              <el-input
                v-model.trim="query.keyword"
                clearable
                placeholder="请输入评价内容或商品名称"
                :prefix-icon="Search"
                @keyup.enter="applyFilter"
              />
            </el-form-item>
            <el-form-item label="星级">
              <el-select v-model="query.rating" clearable placeholder="全部星级">
                <el-option
                  v-for="item in [5, 4, 3, 2, 1]"
                  :key="item"
                  :label="`${item} 星`"
                  :value="item"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="图片">
              <el-select v-model="query.hasImages" clearable placeholder="全部评价">
                <el-option label="有图评价" :value="true" />
                <el-option label="无图评价" :value="false" />
              </el-select>
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="query.status" clearable placeholder="全部状态">
                <el-option label="公开" :value="1" />
                <el-option label="已隐藏" :value="2" />
              </el-select>
            </el-form-item>
            <el-form-item label="排序">
              <el-select v-model="query.sortBy" placeholder="排序方式">
                <el-option label="最新评价" value="latest" />
                <el-option label="评分从高到低" value="ratingHigh" />
                <el-option label="评分从低到高" value="ratingLow" />
              </el-select>
            </el-form-item>
            <div class="query-actions">
              <el-button type="primary" :icon="Search" :loading="loading" @click="applyFilter">
                查询
              </el-button>
              <el-button :icon="RotateCcw" @click="resetFilter">重置</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </section>

    <p v-if="pageError" class="page-error" role="alert">{{ pageError }}</p>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <div>
          <h2>商品评价</h2>
          <span class="muted-text">
            {{ loading ? '正在查询' : `共 ${total} 条评价，隐藏评价不参与公开统计` }}
          </span>
        </div>
        <el-tooltip content="刷新评价列表" placement="bottom">
          <el-button
            :icon="RefreshCw"
            circle
            aria-label="刷新评价列表"
            :loading="loading"
            @click="loadReviews"
          />
        </el-tooltip>
      </header>

      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="reviews"
          row-key="reviewId"
          empty-text="暂无符合条件的评价"
        >
          <el-table-column label="商品与订单" min-width="246">
            <template #default="{ row }">
              <div class="review-product">
                <span class="product-icon"><Armchair :size="17" /></span>
                <div class="review-product__copy">
                  <strong :title="row.productName">{{ row.productName || '商品信息缺失' }}</strong>
                  <small>{{ row.orderNo || '-' }}</small>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="消费者" min-width="150">
            <template #default="{ row }">
              <div class="consumer-cell">
                <strong>{{ row.displayName || '已购用户' }}</strong>
                <small>SKU {{ row.skuCode || '-' }}</small>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="评分" width="154">
            <template #default="{ row }">
              <div class="rating-cell">
                <el-rate :model-value="Number(row.rating)" disabled size="small" />
                <span>{{ row.rating }} 星</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="评价内容" min-width="350">
            <template #default="{ row }">
              <div class="content-cell">
                <p>{{ row.content || '未填写评价内容' }}</p>
                <small v-if="row.status === 2 && row.hiddenReason">
                  隐藏原因：{{ row.hiddenReason }}
                </small>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="评价图片" width="154">
            <template #default="{ row }">
              <div v-if="row.imageUrls?.length" class="review-images">
                <el-image
                  v-for="(imageUrl, index) in row.imageUrls.slice(0, 2)"
                  :key="`${row.reviewId}-${index}`"
                  :src="imageUrl"
                  :preview-src-list="row.imageUrls"
                  :initial-index="index"
                  fit="cover"
                  lazy
                  preview-teleported
                  class="review-thumb"
                >
                  <template #placeholder>
                    <span class="thumb-feedback">加载</span>
                  </template>
                  <template #error>
                    <span class="thumb-feedback">失效</span>
                  </template>
                </el-image>
                <span v-if="row.imageUrls.length > 2" class="image-count">
                  +{{ row.imageUrls.length - 2 }}
                </span>
              </div>
              <span v-else class="empty-cell">-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="106">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="plain" class="nowrap">
                {{ row.status === 1 ? '公开' : '已隐藏' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="评价时间" width="178">
            <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="102" fixed="right" align="center">
            <template #default="{ row }">
              <el-button
                link
                :type="row.status === 1 ? 'danger' : 'primary'"
                class="nowrap-action"
                @click="openAction(row)"
              >
                {{ row.status === 1 ? '隐藏' : '恢复' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="table-pagination">
        <el-pagination
          v-model:current-page="pageNum"
          background
          layout="total, prev, pager, next"
          :page-size="pageSize"
          :total="total"
          @current-change="loadReviews"
        />
      </div>
    </section>

    <el-dialog
      v-model="dialog.visible"
      :title="dialog.row?.status === 1 ? '隐藏评价' : '恢复评价'"
      width="480px"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div class="dialog-review-summary">
        <strong>{{ dialog.row?.productName }}</strong>
        <span>{{ dialog.row?.displayName || '已购用户' }} · {{ dialog.row?.rating }} 星</span>
        <p>{{ dialog.row?.content }}</p>
      </div>
      <el-form label-position="top">
        <el-form-item
          :label="dialog.row?.status === 1 ? '隐藏原因（必填）' : '恢复说明（选填）'"
        >
          <el-input
            v-model.trim="dialog.reason"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            :placeholder="
              dialog.row?.status === 1 ? '请填写隐藏评价的管理原因' : '可补充恢复展示说明'
            "
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button
          :type="dialog.row?.status === 1 ? 'danger' : 'primary'"
          :loading="dialog.submitting"
          @click="confirmAction"
        >
          确认{{ dialog.row?.status === 1 ? '隐藏' : '恢复' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { Armchair, RefreshCw, RotateCcw, Search } from '@lucide/vue'
import { hideAdminReview, listAdminReviews, restoreAdminReview } from '@/api/commerce/reviews'
import { resolveAdminImage } from '@/lib/image'

const query = reactive({
  keyword: '',
  rating: '',
  hasImages: '',
  status: '',
  sortBy: 'latest',
})
const reviews = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = 10
const loading = ref(false)
const pageError = ref('')
const dialog = reactive({
  visible: false,
  row: null,
  reason: '',
  submitting: false,
})

function formatDateTime(value) {
  return value ? String(value).replace('T', ' ') : '-'
}

function normalizeReview(row) {
  return {
    ...row,
    imageUrls: (row.imageUrls || []).map((imageUrl) => resolveAdminImage(imageUrl)),
  }
}

async function loadReviews() {
  loading.value = true
  pageError.value = ''
  try {
    const params = {
      pageNum: pageNum.value,
      pageSize,
      sortBy: query.sortBy || 'latest',
    }
    if (query.keyword) params.keyword = query.keyword
    if (query.rating) params.rating = query.rating
    if (query.hasImages !== '') params.hasImages = query.hasImages
    if (query.status) params.status = query.status
    const result = await listAdminReviews(params)
    reviews.value = (result.content || []).map(normalizeReview)
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    reviews.value = []
    total.value = 0
    pageError.value = error?.message || '评价列表加载失败'
  } finally {
    loading.value = false
  }
}

function applyFilter() {
  pageNum.value = 1
  loadReviews()
}

function resetFilter() {
  Object.assign(query, {
    keyword: '',
    rating: '',
    hasImages: '',
    status: '',
    sortBy: 'latest',
  })
  applyFilter()
}

function openAction(row) {
  Object.assign(dialog, {
    visible: true,
    row,
    reason: '',
    submitting: false,
  })
}

async function confirmAction() {
  if (dialog.submitting || !dialog.row) return
  const shouldHide = dialog.row.status === 1
  if (shouldHide && !dialog.reason) {
    ElMessage.warning('请填写隐藏原因')
    return
  }
  dialog.submitting = true
  try {
    const payload = {
      reviewId: dialog.row.reviewId,
      reason: dialog.reason || null,
    }
    if (shouldHide) {
      await hideAdminReview(payload)
    } else {
      await restoreAdminReview(payload)
    }
    dialog.visible = false
    ElMessage.success(shouldHide ? '评价已隐藏' : '评价已恢复')
    await loadReviews()
  } catch (error) {
    ElMessage.error(error?.message || (shouldHide ? '隐藏评价失败' : '恢复评价失败'))
  } finally {
    dialog.submitting = false
  }
}

onMounted(loadReviews)
</script>

<style scoped>
.review-query-grid {
  display: grid;
  grid-template-columns:
    minmax(270px, 1.4fr) minmax(130px, 0.56fr)
    minmax(140px, 0.6fr) minmax(140px, 0.6fr)
    minmax(172px, 0.72fr) auto;
  gap: 12px;
  align-items: end;
}

.admin-panel__header > div {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.admin-panel__header .muted-text {
  font-size: 11px;
}

.page-error {
  padding: 12px 14px;
  color: #9a4438;
  background: #f8ece9;
  border: 1px solid #eed3cd;
  border-radius: 6px;
  font-size: 12px;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.review-product {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 9px;
}

.product-icon {
  display: inline-grid;
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  place-items: center;
  color: #7a563d;
  background: #f0ebe6;
  border-radius: 5px;
}

.review-product__copy,
.consumer-cell {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.review-product__copy strong,
.consumer-cell strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.review-product__copy small,
.consumer-cell small {
  overflow: hidden;
  color: #776a5f;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rating-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}

.rating-cell span {
  color: #846100;
  font-size: 11px;
  white-space: nowrap;
}

.content-cell {
  display: grid;
  gap: 4px;
}

.content-cell p {
  margin: 0;
  color: #4f443a;
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.content-cell small {
  color: #9c3936;
  font-size: 11px;
  line-height: 1.5;
}

.review-images {
  display: flex;
  min-height: 42px;
  align-items: center;
  gap: 5px;
}

.review-thumb {
  width: 42px;
  height: 42px;
  overflow: hidden;
  background: #eee7df;
  border-radius: 5px;
}

.thumb-feedback {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  color: #776a5f;
  font-size: 10px;
}

.image-count {
  color: #67594d;
  font-size: 11px;
  white-space: nowrap;
}

.empty-cell {
  color: #94877b;
  font-size: 12px;
}

.nowrap,
.nowrap-action {
  white-space: nowrap;
}

.dialog-review-summary {
  display: grid;
  gap: 5px;
  margin-bottom: 16px;
  padding: 12px 14px;
  background: #f7f2ed;
  border: 1px solid #ece4dc;
  border-radius: 6px;
}

.dialog-review-summary strong {
  color: #2d2318;
  font-size: 13px;
}

.dialog-review-summary span {
  color: #776a5f;
  font-size: 11px;
}

.dialog-review-summary p {
  display: -webkit-box;
  overflow: hidden;
  margin: 2px 0 0;
  color: #4f443a;
  font-size: 12px;
  line-height: 1.65;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

@media (max-width: 1500px) {
  .review-query-grid {
    grid-template-columns: repeat(3, minmax(190px, 1fr));
  }
}

@media (max-width: 760px) {
  .review-query-grid {
    grid-template-columns: 1fr;
  }

  .query-actions {
    width: 100%;
  }
}
</style>
