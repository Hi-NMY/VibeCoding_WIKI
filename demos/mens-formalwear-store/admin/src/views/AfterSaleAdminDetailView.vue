<template>
  <AdminShell
    title="售后详情"
    :description="`售后 ${afterSale.afterSaleNo} · 处理过程只追加时间线事件。`"
    breadcrumb="售后管理"
  >
    <template #actions
      ><el-button @click="$router.push('/after-sales')">返回列表</el-button
      ><el-button v-if="afterSale.status === '待审核'" type="primary" @click="auditVisible = true"
        >审核售后</el-button
      ><el-button v-if="afterSale.status === '待收货'" type="primary" @click="openReceive"
        >确认收到退货</el-button
      ><el-button v-if="afterSale.status === '待退款'" type="primary" @click="refundVisible = true"
        >处理退款</el-button
      ></template
    >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-card-header">
          <h2>售后信息</h2>
          <AdminStatusTag :status="afterSale.status" :label="afterSale.status" />
        </div>
        <dl class="admin-descriptions">
          <div>
            <dt>售后编号</dt>
            <dd>{{ afterSale.afterSaleNo }}</dd>
          </div>
          <div>
            <dt>关联订单</dt>
            <dd>{{ afterSale.orderNo }}</dd>
          </div>
          <div>
            <dt>顾客</dt>
            <dd>{{ afterSale.customer }} · {{ afterSale.phone }}</dd>
          </div>
          <div>
            <dt>售后类型</dt>
            <dd>{{ afterSale.type }}</dd>
          </div>
          <div>
            <dt>售后原因</dt>
            <dd>{{ afterSale.reason }}</dd>
          </div>
          <div>
            <dt>申请时间</dt>
            <dd>{{ afterSale.appliedAt }}</dd>
          </div>
          <div>
            <dt>说明</dt>
            <dd>{{ afterSale.description }}</dd>
          </div>
          <div>
            <dt>退款金额</dt>
            <dd>¥{{ afterSale.refundAmount }}</dd>
          </div>
        </dl>
      </section>
      <div class="admin-detail-grid">
        <section class="admin-card">
          <div class="admin-card-header"><h2>售后商品行</h2></div>
          <el-table :data="afterSale.items" size="small"
            ><el-table-column prop="productName" label="商品" min-width="220" /><el-table-column
              prop="originalSku"
              label="原规格"
              width="130" /><el-table-column
              prop="targetSku"
              label="目标规格"
              width="130" /><el-table-column prop="quantity" label="数量" width="80"
          /></el-table>
          <div class="admin-card-header timeline-head">
            <div class="admin-list-heading">
              <el-button @click="remarkVisible = true">新增内部备注</el-button>
              <h2>处理时间线</h2>
            </div>
          </div>
          <el-timeline
            ><el-timeline-item
              v-for="event in afterSale.timeline"
              :key="event.time"
              :timestamp="event.time"
              ><strong>{{ event.type }}</strong>
              <p>{{ event.text }}</p>
              <el-tag size="small" :type="event.visibility === '内部' ? 'info' : 'success'">{{
                event.visibility
              }}</el-tag></el-timeline-item
            ></el-timeline
          >
        </section>
        <aside class="admin-detail-aside">
          <section class="admin-card">
            <div class="admin-card-header"><h2>处理操作</h2></div>
            <div class="admin-action-stack">
              <el-button
                v-if="afterSale.status === '待审核'"
                type="primary"
                @click="auditVisible = true"
                >审核售后</el-button
              ><el-button
                v-if="afterSale.status === '待收货'"
                type="primary"
                @click="openReceive"
                >确认收到退货</el-button
              ><el-button
                v-if="afterSale.status === '待退款'"
                type="primary"
                @click="refundVisible = true"
                >模拟退款</el-button
              ><el-button v-if="afterSale.status === '待补发'" @click="openExchange"
                >换货补发</el-button
              >
            </div>
          </section>
        </aside>
      </div>
    </div>
    <el-dialog v-model="auditVisible" title="审核售后" width="480px"
      ><el-form label-position="top"
        ><el-form-item label="审核结果"
          ><el-radio-group v-model="audit.result"
            ><el-radio value="同意">同意</el-radio
            ><el-radio value="拒绝">拒绝</el-radio></el-radio-group
          ></el-form-item
        ><el-form-item label="审核意见"
          ><el-input v-model="audit.opinion" type="textarea" :rows="3" /></el-form-item></el-form
      ><template #footer
        ><el-button @click="auditVisible = false">取消</el-button
        ><el-button type="primary" @click="saveAudit">提交</el-button></template
      ></el-dialog
    >
    <el-dialog v-model="receiveVisible" title="确认收到退货" width="640px">
      <el-form label-position="top">
        <el-table :data="receiveItems" size="small">
          <el-table-column prop="label" label="商品规格" min-width="180" />
          <el-table-column prop="quantity" label="售后数量" width="80" />
          <el-table-column label="可销售" width="120">
            <template #default="{ row }">
              <el-input-number
                v-model="row.sellableQuantity"
                :min="0"
                :max="row.quantity"
                :controls="false"
                style="width: 90px"
              />
            </template>
          </el-table-column>
          <el-table-column label="不可销售" width="120">
            <template #default="{ row }">
              <el-input-number
                v-model="row.unsellableQuantity"
                :min="0"
                :max="row.quantity"
                :controls="false"
                style="width: 90px"
              />
            </template>
          </el-table-column>
        </el-table>
      </el-form>
      <template #footer>
        <el-button @click="receiveVisible = false">取消</el-button>
        <el-button type="primary" @click="saveReceive">确认收货</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="refundVisible" title="模拟退款" width="440px"
      ><el-alert
        title="退款金额由服务端按订单行实付金额计算，不可修改。"
        type="info"
        :closable="false"
      />
      <div class="refund-choice">
        <el-button type="success" @click="finishRefund(true)">模拟退款成功</el-button
        ><el-button type="danger" @click="finishRefund(false)">模拟退款失败</el-button>
      </div></el-dialog
    >
    <el-dialog v-model="remarkVisible" title="新增内部备注" width="440px"
      ><el-input v-model="remark" type="textarea" :rows="4" /><template #footer
        ><el-button @click="remarkVisible = false">取消</el-button
        ><el-button type="primary" @click="addRemark">保存备注</el-button></template
      ></el-dialog
    >
    <el-dialog v-model="exchangeVisible" title="换货补发" width="440px"
      ><el-form label-position="top"
        ><el-form-item label="快递公司"
          ><el-select v-model="exchange.courierId"
            ><el-option
              v-for="courier in couriers"
              :key="courier.id"
              :label="courier.itemName"
              :value="courier.id" /></el-select></el-form-item
        ><el-form-item label="运单号"
          ><el-input v-model="exchange.trackingNo" /></el-form-item></el-form
      ><template #footer
        ><el-button @click="exchangeVisible = false">取消</el-button
        ><el-button type="primary" @click="confirmExchange">确认补发</el-button></template
      ></el-dialog
    >
  </AdminShell>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getDictionaries } from '@/api/catalog/dictionaries'
import {
  addAfterSaleNote,
  auditAfterSale,
  getAdminAfterSaleDetail,
  processAfterSaleRefund,
  receiveAfterSaleReturn,
  shipAfterSaleExchange,
} from '@/api/aftersales/afterSales'

const route = useRoute()
const afterSale = ref({ items: [], timeline: [] })
const auditVisible = ref(false)
const receiveVisible = ref(false)
const refundVisible = ref(false)
const remarkVisible = ref(false)
const exchangeVisible = ref(false)
const remark = ref('')
const audit = reactive({ result: '同意', opinion: '' })
const receiveItems = ref([])
const exchange = reactive({ courierId: '', trackingNo: '' })
const couriers = ref([])
const submitting = ref(false)

const statusLabels = {
  1: '待审核',
  2: '已拒绝',
  3: '待寄回',
  4: '待收货',
  5: '待退款',
  6: '待补发',
  7: '已补发',
  8: '已完成',
  9: '已取消',
  10: '已关闭',
}
const typeLabels = { 1: '仅退款', 2: '退货退款', 3: '换货' }

document.title = '售后详情 · 正式男士正装运营管理'

function errorMessage(error) {
  return error?.response?.data?.message ?? error?.data?.message ?? '请求失败'
}
function normalize(data) {
  return {
    ...data,
    statusCode: data.status,
    status: statusLabels[data.status],
    type: typeLabels[data.afterSaleType],
    customer: data.customerName,
    phone: data.customerPhone,
    reason: data.reasonName,
    refundAmount: data.totalRefundAmount,
    items: data.items.map((item) => ({
      ...item,
      originalSku: `${item.colorName} / ${item.sizeName}`,
      targetSku: item.targetSkuId ? `SKU ${item.targetSkuId}` : '',
    })),
    timeline: data.events.map((event) => ({
      type: event.type,
      text: event.description,
      time: event.eventAt,
      visibility: event.visibility === 2 ? '内部' : '顾客可见',
    })),
  }
}
async function load() {
  try {
    afterSale.value = normalize(await getAdminAfterSaleDetail(route.params.afterSaleId))
    document.title = `${afterSale.value.afterSaleNo} · 售后详情`
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}
async function saveAudit() {
  if (!audit.opinion) return ElMessage.warning('请填写审核意见')
  try {
    afterSale.value = normalize(
      await auditAfterSale({
        afterSaleId: route.params.afterSaleId,
        approved: audit.result === '同意',
        opinion: audit.opinion,
      }),
    )
    auditVisible.value = false
    ElMessage.success('售后审核已提交')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}
async function saveReceive() {
  const invalid = receiveItems.value.find(
    (item) => item.sellableQuantity + item.unsellableQuantity !== item.quantity,
  )
  if (invalid) {
    ElMessage.warning(`请确认“${invalid.label}”的验收数量合计等于售后数量`)
    return
  }
  try {
    const items = receiveItems.value.map((item) => ({
      afterSaleItemId: item.afterSaleItemId,
      sellableQuantity: item.sellableQuantity,
      unsellableQuantity: item.unsellableQuantity,
    }))
    afterSale.value = normalize(
      await receiveAfterSaleReturn({
        afterSaleId: route.params.afterSaleId,
        items,
      }),
    )
    receiveVisible.value = false
    ElMessage.success('退货已确认收货')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}

function openReceive() {
  receiveItems.value = afterSale.value.items.map((item) => ({
    afterSaleItemId: item.id,
    label: `${item.productName} / ${item.originalSku}`,
    quantity: item.quantity,
    sellableQuantity: item.quantity,
    unsellableQuantity: 0,
  }))
  receiveVisible.value = true
}
async function finishRefund(success) {
  try {
    submitting.value = true
    afterSale.value = normalize(
      await processAfterSaleRefund({
        afterSaleId: route.params.afterSaleId,
        result: success ? 'SUCCESS' : 'FAIL',
        requestNo: crypto.randomUUID(),
      }),
    )
    refundVisible.value = false
    success ? ElMessage.success('退款成功') : ElMessage.error('模拟退款失败，可重试')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  } finally {
    submitting.value = false
  }
}
async function addRemark() {
  if (!remark.value) return
  try {
    afterSale.value = normalize(
      await addAfterSaleNote({
        afterSaleId: route.params.afterSaleId,
        content: remark.value,
      }),
    )
    remark.value = ''
    remarkVisible.value = false
    ElMessage.success('内部备注已追加')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}
async function openExchange() {
  const rows = await getDictionaries('COURIER')
  couriers.value = rows
  exchange.courierId = rows[0]?.id || ''
  exchange.trackingNo = ''
  exchangeVisible.value = true
}
async function confirmExchange() {
  if (!exchange.trackingNo || !exchange.courierId) {
    return ElMessage.warning('请选择快递公司并填写运单号')
  }
  try {
    afterSale.value = normalize(
      await shipAfterSaleExchange({
        afterSaleId: route.params.afterSaleId,
        courierId: exchange.courierId,
        trackingNo: exchange.trackingNo,
      }),
    )
    exchangeVisible.value = false
    ElMessage.success('换货已补发')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}
onMounted(load)
</script>

<style scoped>
.timeline-head {
  margin-top: 22px;
}
.timeline-head + :deep(.el-timeline) {
  padding-left: 2px;
}
.timeline-head p,
:deep(.el-timeline-item__content) p {
  margin: 4px 0;
  color: var(--admin-text-secondary);
  font-size: 12px;
}
.refund-choice {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}
</style>
