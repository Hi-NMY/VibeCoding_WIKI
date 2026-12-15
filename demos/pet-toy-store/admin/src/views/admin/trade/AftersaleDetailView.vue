<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, CircleX, RotateCcw } from '@lucide/vue'
import {
  approveAfterSale,
  getAdminAfterSale,
  refundAfterSale,
  rejectAfterSale,
} from '@/api/trade/aftersales'

const route = useRoute()
const record = ref(null)
const loading = ref(false)
const submitting = ref(false)
const reviewOpen = ref(false)
const refundOpen = ref(false)
const reviewDecision = ref('PASS')
const rejectReason = ref('')
const rejectError = ref('')

const timeline = computed(() => {
  if (!record.value) return []
  return [
    { time: record.value.appliedAt, text: '用户提交售后申请' },
    record.value.approvedAt ? { time: record.value.approvedAt, text: '审核通过，进入待退款' } : null,
    record.value.rejectReason ? { time: record.value.appliedAt, text: `审核拒绝：${record.value.rejectReason}` } : null,
    record.value.refund?.refundedAt
      ? { time: record.value.refund.refundedAt, text: '模拟退款完成' }
      : null,
  ].filter(Boolean)
})

onMounted(loadRecord)
watch(() => route.params.aftersaleId, loadRecord)

async function loadRecord() {
  loading.value = true
  try {
    record.value = await getAdminAfterSale(route.params.aftersaleId)
  } catch (error) {
    record.value = null
    ElMessage.error(error?.message || '售后详情加载失败')
  } finally {
    loading.value = false
  }
}

function openReview() {
  reviewDecision.value = 'PASS'
  rejectReason.value = ''
  rejectError.value = ''
  reviewOpen.value = true
}

async function submitReview() {
  if (reviewDecision.value === 'REJECT' && !rejectReason.value.trim()) {
    rejectError.value = '拒绝时必须填写原因'
    return
  }
  submitting.value = true
  try {
    record.value = reviewDecision.value === 'PASS'
      ? await approveAfterSale(record.value.id)
      : await rejectAfterSale(record.value.id, rejectReason.value.trim())
    reviewOpen.value = false
    ElMessage.success('售后审核结果已保存')
  } catch (error) {
    ElMessage.error(error?.message || '售后审核失败')
  } finally {
    submitting.value = false
  }
}

async function executeRefund() {
  submitting.value = true
  try {
    record.value = await refundAfterSale(record.value.id)
    refundOpen.value = false
    ElMessage.success('退款已完成')
  } catch (error) {
    ElMessage.error(error?.message || '退款失败')
  } finally {
    submitting.value = false
  }
}

function amountText(value) {
  return value == null ? '待退款' : `¥${Number(value).toFixed(2)}`
}
</script>

<template>
  <div v-if="record" v-loading="loading" class="admin-page">
    <header class="detail-actions">
      <RouterLink class="back-link" to="/admin/aftersales">
        <ArrowLeft :size="16" />
        返回售后列表
      </RouterLink>
      <div>
        <el-button v-if="record.status === 1" type="primary" @click="openReview">
          审核售后
        </el-button>
        <el-button v-if="record.status === 2" type="primary" @click="refundOpen = true">
          执行退款
        </el-button>
      </div>
    </header>

    <section class="status-band">
      <span class="status-icon"><RotateCcw :size="23" /></span>
      <div>
        <p>{{ record.afterSaleTypeLabel }} · {{ record.orderNo }}</p>
        <h1>{{ record.statusLabel }}</h1>
        <span>申请时间 {{ record.appliedAt }}</span>
      </div>
      <strong>{{ amountText(record.refundAmount) }}</strong>
    </section>

    <div class="detail-grid">
      <section class="admin-panel">
        <header class="admin-panel-head">
          <div><h2>售后信息</h2><span>用户 #{{ record.userId }}</span></div>
        </header>
        <div class="product-row">
          <span class="product-thumb"><RotateCcw :size="18" /></span>
          <div>
            <strong>{{ record.productName }}</strong>
            <span>{{ record.specText }}</span>
          </div>
          <strong>{{ amountText(record.refundAmount) }}</strong>
        </div>
        <el-descriptions :column="2" border class="detail-descriptions">
          <el-descriptions-item label="售后原因">
            {{ record.reasonText || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="申请期限">
            {{ record.deadlineAt || '整单取消无退货期限' }}
          </el-descriptions-item>
          <el-descriptions-item label="返还积分">{{ record.pointsReturned }}</el-descriptions-item>
          <el-descriptions-item label="扣回积分">{{ record.pointsDeducted }}</el-descriptions-item>
          <el-descriptions-item v-if="record.rejectReason" label="拒绝原因" :span="2">
            {{ record.rejectReason }}
          </el-descriptions-item>
        </el-descriptions>
      </section>

      <section class="admin-panel">
        <header class="admin-panel-head">
          <div><h2>处理记录</h2><span>审核与退款进度</span></div>
        </header>
        <el-timeline>
          <el-timeline-item v-for="item in timeline" :key="`${item.time}-${item.text}`" :timestamp="item.time">
            <p>{{ item.text }}</p>
          </el-timeline-item>
        </el-timeline>
      </section>
    </div>

    <el-dialog v-model="reviewOpen" title="售后审核" width="480px">
      <el-form label-position="top">
        <el-form-item label="审核结果">
          <el-radio-group v-model="reviewDecision">
            <el-radio value="PASS">审核通过</el-radio>
            <el-radio value="REJECT">拒绝申请</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="reviewDecision === 'REJECT'" label="拒绝原因" :error="rejectError">
          <el-input v-model="rejectReason" type="textarea" :rows="4" maxlength="255" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reviewOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitReview">
          提交审核
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="refundOpen" title="执行退款" width="460px">
      <div class="refund-confirm">
        <span><CircleX :size="22" /></span>
        <p>
          本次将退款 <strong>{{ amountText(record.refundAmount) }}</strong>，
          并同步处理积分退回、积分扣回和会员等级。
        </p>
      </div>
      <template #footer>
        <el-button @click="refundOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="executeRefund">
          确认退款
        </el-button>
      </template>
    </el-dialog>
  </div>
  <el-empty v-else v-loading="loading" description="没有找到这条售后记录" />
</template>

<style scoped>
.detail-actions {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.back-link {
  align-items: center;
  color: var(--admin-text-regular);
  display: inline-flex;
  font-size: 12px;
  gap: 6px;
  text-decoration: none;
}

.status-band {
  align-items: center;
  background: #263238;
  border-radius: 12px;
  color: #fff;
  display: flex;
  gap: 16px;
  padding: 22px 24px;
}

.status-icon {
  align-items: center;
  background: var(--el-color-primary);
  border-radius: 10px;
  color: #263238;
  display: flex;
  height: 48px;
  justify-content: center;
  width: 48px;
}

.status-band p {
  color: #b9c6cb;
  font-size: 11px;
  margin: 0 0 4px;
}

.status-band h1 {
  font-size: 22px;
  margin: 0;
}

.status-band div > span {
  color: #b9c6cb;
  display: block;
  font-size: 11px;
  margin-top: 5px;
}

.status-band > strong {
  color: var(--el-color-primary-light-3);
  font-size: 26px;
  margin-left: auto;
}

.detail-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1.5fr) minmax(360px, 1fr);
}

.product-row {
  align-items: center;
  background: var(--admin-page-bg);
  border-radius: 9px;
  display: flex;
  gap: 12px;
  padding: 14px;
}

.product-thumb {
  align-items: center;
  background: #fff;
  border-radius: 8px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  height: 40px;
  justify-content: center;
  width: 40px;
}

.product-row > div {
  flex: 1;
}

.product-row div strong,
.product-row div span {
  display: block;
}

.product-row div span {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

.detail-descriptions {
  margin-top: 16px;
}

.refund-confirm {
  align-items: flex-start;
  display: flex;
  gap: 12px;
}

.refund-confirm > span {
  align-items: center;
  background: var(--el-color-primary-light-9);
  border-radius: 10px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  flex: 0 0 40px;
  height: 40px;
  justify-content: center;
}

.refund-confirm p {
  line-height: 1.7;
  margin: 0;
}
</style>
