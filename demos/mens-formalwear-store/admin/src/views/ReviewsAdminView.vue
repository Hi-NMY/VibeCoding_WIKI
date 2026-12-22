<template>
  <AdminShell
    title="评价管理"
    description="查询有效评价、结构化穿着反馈和管理员官方回复。"
    breadcrumb="用户与营销"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar">
          <div class="admin-query-item">
            <span>商品或顾客</span
            ><el-input v-model="keyword" placeholder="请输入关键词" clearable />
          </div>
          <div class="admin-query-item">
            <span>回复状态</span
            ><el-select v-model="replyStatus" placeholder="全部"
              ><el-option label="全部" value="" /><el-option
                label="已回复"
                value="已回复" /><el-option label="未回复" value="未回复"
            /></el-select>
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" :loading="loading" @click="searchReviews">查询</el-button
            ><el-button @click="resetFilters">重置</el-button>
          </div>
        </div>
      </section>
      <section class="admin-card">
        <el-table v-loading="loading" :data="rows" stripe
          ><el-table-column prop="product" label="商品" min-width="200" /><el-table-column
            prop="customer"
            label="顾客"
            width="100"
          /><el-table-column label="评分" width="130"
            ><template #default="{ row }"
              ><el-rate :model-value="row.rating" disabled /></template></el-table-column
          ><el-table-column
            prop="content"
            label="评价内容"
            min-width="260"
            show-overflow-tooltip
          /><el-table-column prop="fitFeedback" label="合身" width="90" /><el-table-column
            prop="sizeAdvice"
            label="选码建议"
            width="100"
          /><el-table-column label="回复状态" width="100"
            ><template #default="{ row }"
              ><el-tag :type="row.reply ? 'success' : 'warning'" size="small">{{
                row.reply ? '已回复' : '未回复'
              }}</el-tag></template
            ></el-table-column
          ><el-table-column prop="createdAt" label="评价时间" min-width="180" /><el-table-column
            label="操作"
            width="120"
            ><template #default="{ row }"
              ><el-button link type="primary" :disabled="Boolean(row.reply)" @click="openReply(row)"
                >回复</el-button
              ><el-button link type="primary" @click="openView(row)">查看</el-button></template
            ></el-table-column
          ></el-table
        >
        <div class="admin-pagination">
          <el-pagination
            v-model:current-page="pageNum"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50]"
            :total="totalSize"
            layout="total, sizes, prev, pager, next"
            @current-change="load"
            @size-change="handlePageSizeChange"
          />
        </div>
      </section>
    </div>
    <el-dialog v-model="replyVisible" title="回复评价" width="520px"
      ><el-form label-position="top"
        ><el-form-item label="官方回复"
          ><el-input
            v-model="replyContent"
            type="textarea"
            :rows="5"
            maxlength="1000"
            show-word-limit /></el-form-item></el-form
      ><template #footer
        ><el-button @click="replyVisible = false">取消</el-button
        ><el-button type="primary" @click="submitReply">提交回复</el-button></template
      ></el-dialog
    >
    <el-dialog v-model="viewVisible" title="评价详情" width="680px">
      <div v-if="viewRow" class="review-detail">
        <div class="review-detail-head">
          <div>
            <span>{{ viewRow.product }}</span>
            <div class="review-person-row">
              <strong>{{ viewRow.customer }}</strong>
              <el-rate :model-value="viewRow.rating" disabled />
            </div>
          </div>
        </div>
        <p class="review-detail-content">{{ viewRow.content }}</p>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="合身反馈">{{ viewRow.fitFeedback }}</el-descriptions-item>
          <el-descriptions-item label="选码建议">{{ viewRow.sizeAdvice }}</el-descriptions-item>
          <el-descriptions-item label="评价时间">{{ viewRow.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="回复状态">
            {{ viewRow.reply ? '已回复' : '未回复' }}
          </el-descriptions-item>
          <el-descriptions-item label="官方回复" :span="2">
            {{ viewRow.reply || '暂未回复' }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
      <template #footer
        ><el-button @click="viewVisible = false">关闭</el-button
        ><el-button v-if="viewRow && !viewRow.reply" type="primary" @click="replyFromView"
          >回复评价</el-button
        ></template
      >
    </el-dialog>
  </AdminShell>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import { getAdminReviews, replyReview } from '@/api/review/reviews'

const rows = ref([])
const keyword = ref('')
const replyStatus = ref('')
const replyVisible = ref(false)
const viewVisible = ref(false)
const replyContent = ref('')
const activeRow = ref(null)
const viewRow = ref(null)
const loading = ref(false)
const pageNum = ref(1)
const pageSize = ref(10)
const totalSize = ref(0)
const fitLabels = { 1: '偏紧', 2: '合身', 3: '偏松' }
const adviceLabels = { 1: '大一码', 2: '保持原码', 3: '小一码' }
document.title = '评价管理 · 正式男士正装运营管理'

function normalize(review) {
  return {
    id: review.id,
    product: review.productName,
    customer: review.customerName,
    phone: review.customerPhone,
    rating: review.rating,
    content: review.content,
    fitFeedback: fitLabels[review.fitFeedback] || '未填写',
    sizeAdvice: adviceLabels[review.sizeAdvice] || '未填写',
    reply: review.adminReply,
    createdAt: review.createdAt,
  }
}
async function load() {
  try {
    loading.value = true
    const result = await getAdminReviews({
      keyword: keyword.value || undefined,
      replied:
        replyStatus.value === '已回复'
          ? true
          : replyStatus.value === '未回复'
            ? false
            : undefined,
      pageNum: pageNum.value,
      pageSize: pageSize.value,
    })
    rows.value = result.content.map(normalize)
    totalSize.value = Number(result.totalSize || 0)
  } catch (error) {
    ElMessage.error(error?.response?.data?.message ?? '评价加载失败')
  } finally {
    loading.value = false
  }
}
function resetFilters() {
  keyword.value = ''
  replyStatus.value = ''
  pageNum.value = 1
  load()
}

function searchReviews() {
  pageNum.value = 1
  load()
}

function handlePageSizeChange() {
  pageNum.value = 1
  load()
}
function openReply(row) {
  activeRow.value = row
  replyContent.value = ''
  replyVisible.value = true
}
function openView(row) {
  viewRow.value = row
  viewVisible.value = true
}
function replyFromView() {
  viewVisible.value = false
  openReply(viewRow.value)
}
async function submitReply() {
  if (!replyContent.value) return ElMessage.warning('请输入回复内容')
  try {
    await replyReview({
      reviewId: activeRow.value.id,
      content: replyContent.value,
    })
    replyVisible.value = false
    await load()
    ElMessage.success('官方回复已提交，提交后不可修改')
  } catch (error) {
    ElMessage.error(error?.response?.data?.message ?? '回复失败')
  }
}
onMounted(load)
</script>

<style scoped>
.review-detail {
  display: grid;
  gap: 18px;
}

.review-detail-head {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--admin-border-base);
}

.review-detail-head > div {
  display: grid;
  gap: 7px;
}

.review-detail-head span {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.review-detail-head strong {
  color: var(--admin-text-primary);
  font-size: 16px;
}

.review-person-row {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.review-person-row :deep(.el-rate) {
  display: inline-flex;
  flex: 0 0 auto;
  flex-wrap: nowrap;
}

.review-person-row :deep(.el-rate__item) {
  flex: 0 0 auto;
}

.review-detail-content {
  margin: 0;
  padding: 18px;
  color: var(--admin-text-primary);
  background: var(--admin-table-row-alt-bg);
  font-size: 14px;
  line-height: 1.75;
}
</style>
