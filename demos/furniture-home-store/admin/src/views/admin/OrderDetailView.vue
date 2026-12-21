<template>
  <div v-loading="loading" class="page-stack order-detail">
    <template v-if="order">
      <div class="page-toolbar">
        <div class="detail-meta-line">
          <span>订单号 {{ order.orderNo }}</span>
          <el-tag :type="order.paidAt ? 'success' : 'info'" effect="plain">
            {{ order.paidAt ? '已支付' : '待支付' }}
          </el-tag>
          <el-tag :type="statusTagType(order.status)" effect="plain">
            {{ statusLabel(order.status) }}
          </el-tag>
        </div>
        <div class="page-toolbar__actions">
          <el-button :icon="RefreshCw" :loading="loading" @click="loadOrder"> 刷新 </el-button>
          <el-button @click="router.push('/admin/orders')">返回订单列表</el-button>
          <el-button
            v-if="canSchedule"
            type="primary"
            :icon="CalendarClock"
            @click="openAppointmentDrawer"
          >
            {{ currentAppointment ? '修改预约' : '安排履约' }}
          </el-button>
          <el-button v-if="canStartDelivery" type="primary" plain @click="startFulfillment(3)">
            开始配送
          </el-button>
          <el-button v-if="canStartInstall" type="primary" plain @click="startFulfillment(4)">
            开始安装
          </el-button>
          <el-button v-if="canCompleteDelivery" type="primary" @click="openCompletionDialog(6)">
            完成配送
          </el-button>
          <el-button v-if="canCompleteInstall" type="primary" @click="openCompletionDialog(5)">
            完成安装
          </el-button>
          <el-button
            v-if="canRegisterException"
            type="warning"
            plain
            :icon="CircleAlert"
            @click="openExceptionDialog"
          >
            登记异常
          </el-button>
          <el-button
            v-if="activeException"
            type="warning"
            :icon="CircleAlert"
            @click="resolveException"
          >
            处理异常
          </el-button>
          <el-button
            v-if="canReviewCancel"
            type="primary"
            :icon="RotateCcw"
            @click="openCancelReview"
          >
            审核取消申请
          </el-button>
          <el-button v-if="canAdminCancel" type="danger" plain @click="adminCancelOrder">
            管理员取消
          </el-button>
        </div>
      </div>

      <p v-if="pageError" class="page-error" role="alert">{{ pageError }}</p>

      <div class="order-summary-grid">
        <article v-for="item in summary" :key="item.label" class="summary-item">
          <span>{{ item.label }}</span>
          <strong>{{ item.value }}</strong>
          <small>{{ item.note }}</small>
        </article>
      </div>

      <div class="detail-layout">
        <div class="detail-main">
          <section class="admin-panel">
            <header class="admin-panel__header">
              <h2>订单商品快照</h2>
              <span class="muted-text">{{ order.items?.length || 0 }} 种家具</span>
            </header>
            <div class="admin-panel__body order-items">
              <div v-for="item in order.items" :key="item.orderItemId" class="order-item">
                <span class="order-item-image">
                  <img
                    v-if="item.imageUrl"
                    v-image-state
                    :src="resolveAdminImage(item.imageUrl)"
                    :alt="item.productName"
                    loading="lazy"
                    @error="hideBrokenImage"
                  />
                  <Armchair v-else :size="24" />
                </span>
                <div class="order-item-copy">
                  <strong>{{ item.productName }}</strong>
                  <small>{{ item.skuCode }} · {{ item.specText }}</small>
                </div>
                <span class="order-item-price">
                  {{ formatMoney(item.unitPrice) }} × {{ item.quantity }}
                </span>
              </div>
            </div>
          </section>

          <section class="admin-panel">
            <header class="admin-panel__header">
              <h2>履约记录</h2>
              <el-tag
                v-if="fulfillment"
                :type="fulfillmentTagType(fulfillment.status)"
                effect="plain"
              >
                {{ fulfillmentStatusLabel }}
              </el-tag>
              <span v-else class="muted-text">支付成功后生成</span>
            </header>

            <div v-if="fulfillment" class="admin-panel__body fulfillment-admin-panel">
              <div class="fulfillment-admin-grid">
                <div>
                  <span>当前预约</span>
                  <strong>{{ formatAppointment(currentAppointment) }}</strong>
                </div>
                <div>
                  <span>配送负责人</span>
                  <strong>
                    {{ fulfillment.deliveryName || '待安排' }}
                    <small>{{ fulfillment.deliveryMobile || '' }}</small>
                  </strong>
                </div>
                <div v-if="Number(fulfillment.deliveryMode) === 2">
                  <span>安装负责人</span>
                  <strong>
                    {{ fulfillment.installName || '待安排' }}
                    <small>{{ fulfillment.installMobile || '' }}</small>
                  </strong>
                </div>
                <div>
                  <span>完成时间</span>
                  <strong>{{ formatDateTime(fulfillment.completedAt) }}</strong>
                </div>
              </div>

              <div v-if="fulfillment.adminRemark" class="fulfillment-admin-note">
                <span>管理员备注</span>
                <p>{{ fulfillment.adminRemark }}</p>
              </div>
              <div v-if="fulfillment.completedResult" class="fulfillment-admin-note">
                <span>完成结果</span>
                <p>{{ fulfillment.completedResult }}</p>
              </div>
              <div v-if="fulfillment.confirmDeadline" class="fulfillment-admin-note">
                <span>自动确认截止</span>
                <p>{{ formatDateTime(fulfillment.confirmDeadline) }}</p>
              </div>

              <div v-if="activeException" class="fulfillment-exception-alert">
                <CircleAlert :size="18" :stroke-width="1.5" />
                <div>
                  <strong
                    >待处理异常 · {{ exceptionStageLabel(activeException.exceptionStage) }}</strong
                  >
                  <p>{{ activeException.exceptionType }}：{{ activeException.exceptionDesc }}</p>
                </div>
              </div>

              <div v-if="fulfillment.appointments?.length" class="fulfillment-admin-history">
                <div class="fulfillment-admin-history-title">
                  <CalendarClock :size="16" :stroke-width="1.5" />
                  <strong>预约与改约历史</strong>
                </div>
                <article
                  v-for="appointment in fulfillment.appointments"
                  :key="appointment.appointmentId"
                >
                  <div>
                    <strong>{{ formatAppointment(appointment) }}</strong>
                    <small>{{ appointment.changeReason || '无改约说明' }}</small>
                  </div>
                  <el-tag
                    :type="Number(appointment.status) === 1 ? 'success' : 'info'"
                    effect="plain"
                  >
                    {{ appointmentStatusLabel(appointment.status) }}
                  </el-tag>
                </article>
              </div>

              <div v-if="fulfillment.exceptions?.length" class="fulfillment-admin-history">
                <div class="fulfillment-admin-history-title">
                  <CircleAlert :size="16" :stroke-width="1.5" />
                  <strong>异常历史</strong>
                </div>
                <article v-for="exception in fulfillment.exceptions" :key="exception.exceptionId">
                  <div>
                    <strong>
                      {{ exceptionStageLabel(exception.exceptionStage) }} ·
                      {{ exception.exceptionType }}
                    </strong>
                    <small>{{ exception.exceptionDesc }}</small>
                    <small v-if="exception.resolutionDesc">
                      处理结果：{{ exception.resolutionDesc }}
                    </small>
                  </div>
                  <el-tag
                    :type="Number(exception.status) === 1 ? 'warning' : 'success'"
                    effect="plain"
                  >
                    {{ exceptionStatusLabel(exception.status) }}
                  </el-tag>
                </article>
              </div>

              <div v-if="fulfillment.acceptance" class="fulfillment-admin-note">
                <span>安装验收</span>
                <p>
                  {{ acceptanceResultLabel(fulfillment.acceptance.resultStatus) }}
                  <template v-if="fulfillment.acceptance.acceptanceRemark">
                    · {{ fulfillment.acceptance.acceptanceRemark }}
                  </template>
                </p>
              </div>
            </div>
            <div v-else class="admin-panel__body empty-copy">
              订单支付成功后创建订单级履约记录。
            </div>
          </section>

          <section class="admin-panel">
            <header class="admin-panel__header">
              <h2>收货与金额</h2>
            </header>
            <div class="admin-panel__body info-columns">
              <div class="info-block">
                <h3>收货信息</h3>
                <p>{{ order.receiverName }} · {{ order.receiverMobile }}</p>
                <p>
                  {{ order.province }} {{ order.city }} {{ order.district }}
                  {{ order.detailAddress }}
                </p>
                <p>地址标签：{{ order.addressTag || '未设置' }}</p>
              </div>
              <div class="info-block amounts">
                <p>
                  <span>商品金额</span><strong>{{ formatMoney(order.productAmount) }}</strong>
                </p>
                <p>
                  <span>送装服务费</span><strong>{{ formatMoney(order.serviceFee) }}</strong>
                </p>
                <p>
                  <span>履约方式</span><strong>{{ deliveryModeLabel }}</strong>
                </p>
                <p class="total">
                  <span>订单金额</span><strong>{{ formatMoney(order.payableAmount) }}</strong>
                </p>
              </div>
            </div>
          </section>

          <section v-if="order.cancelRequest" class="admin-panel">
            <header class="admin-panel__header">
              <h2>取消申请</h2>
              <el-tag :type="cancelRequestTagType(order.cancelRequest.status)" effect="plain">
                {{ cancelRequestStatusLabel(order.cancelRequest.status) }}
              </el-tag>
            </header>
            <div class="admin-panel__body cancel-request">
              <div>
                <span>申请原因</span>
                <p>{{ order.cancelRequest.applyReason }}</p>
              </div>
              <div>
                <span>申请时间</span>
                <p>{{ formatDateTime(order.cancelRequest.createdAt) }}</p>
              </div>
              <div v-if="order.cancelRequest.reviewReason">
                <span>审核说明</span>
                <p>{{ order.cancelRequest.reviewReason }}</p>
              </div>
            </div>
          </section>

          <section v-if="order.refunds?.length" class="admin-panel">
            <header class="admin-panel__header">
              <h2>模拟退款记录</h2>
            </header>
            <div class="refund-list">
              <article v-for="refund in order.refunds" :key="refund.refundId">
                <div>
                  <strong>{{ refundSourceLabel(refund.sourceType) }}</strong>
                  <small>{{ formatDateTime(refund.completedAt) }}</small>
                </div>
                <div class="refund-amounts">
                  <span>商品 {{ formatMoney(refund.productRefundAmount) }}</span>
                  <span>服务费 {{ formatMoney(refund.serviceFeeRefundAmount) }}</span>
                </div>
                <strong>{{ formatMoney(refund.refundAmount) }}</strong>
                <el-tag :type="Number(refund.status) === 2 ? 'success' : 'info'" effect="plain">
                  {{ Number(refund.status) === 2 ? '退款成功' : '待退款' }}
                </el-tag>
              </article>
            </div>
          </section>
        </div>

        <aside class="detail-side">
          <section class="admin-panel">
            <header class="admin-panel__header"><h2>消费者</h2></header>
            <div class="admin-panel__body customer-card">
              <span class="customer-avatar">{{ consumerInitial }}</span>
              <div>
                <strong>{{ order.nickname || order.username || order.receiverName }}</strong>
                <small>
                  @{{ order.username || 'unknown' }} ·
                  {{ order.consumerMobile || order.receiverMobile }}
                </small>
              </div>
              <el-button link type="primary" @click="router.push('/admin/consumers')">
                查看资料
              </el-button>
            </div>
          </section>

          <section class="admin-panel">
            <header class="admin-panel__header"><h2>支付记录</h2></header>
            <div v-if="order.payment" class="admin-panel__body payment-card">
              <span>本地模拟支付</span>
              <strong>{{ formatMoney(order.payment.payAmount) }}</strong>
              <small>{{ formatDateTime(order.payment.paidAt) }}</small>
            </div>
            <div v-else class="admin-panel__body empty-copy">尚未完成支付</div>
          </section>

          <section class="admin-panel">
            <header class="admin-panel__header"><h2>订单时间线</h2></header>
            <div class="admin-panel__body">
              <ol v-if="order.timeline?.length" class="timeline">
                <li v-for="item in order.timeline" :key="item.logId">
                  <span class="timeline-dot is-success"></span>
                  <div>
                    <strong>{{ timelineTitle(item) }}</strong>
                    <small>
                      {{ statusLabel(item.toStatus) }} · {{ formatDateTime(item.createdAt) }}
                    </small>
                  </div>
                </li>
              </ol>
              <p v-else class="empty-copy">暂无状态记录</p>
            </div>
          </section>
        </aside>
      </div>

      <el-drawer v-model="cancelDrawerVisible" title="审核取消申请" size="min(520px, 94vw)">
        <el-alert
          type="warning"
          :closable="false"
          show-icon
          title="取消审核期间订单暂停履约；通过后将回补库存、完成模拟退款并通知消费者。"
        />
        <el-form label-position="top" class="drawer-form">
          <el-form-item label="申请原因">
            <el-input
              :model-value="order?.cancelRequest?.applyReason"
              type="textarea"
              :rows="2"
              disabled
            />
          </el-form-item>
          <el-form-item label="审核结果">
            <el-radio-group v-model="cancelReview.approved">
              <el-radio :value="true">通过取消</el-radio>
              <el-radio :value="false">拒绝申请</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="审核说明" :error="cancelReviewError">
            <el-input
              v-model="cancelReview.reason"
              type="textarea"
              :rows="4"
              maxlength="255"
              show-word-limit
              placeholder="拒绝时必须填写原因"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="cancelDrawerVisible = false">取消</el-button>
          <el-button type="primary" :loading="reviewing" @click="submitCancelReview">
            确认审核
          </el-button>
        </template>
      </el-drawer>

      <el-drawer
        v-model="appointmentDrawerVisible"
        :title="currentAppointment ? '修改履约预约' : '安排履约'"
        size="min(560px, 94vw)"
      >
        <el-form label-position="top">
          <el-form-item label="预约日期" :error="appointmentErrors.appointmentDate">
            <el-date-picker
              v-model="appointmentForm.appointmentDate"
              type="date"
              placeholder="选择预约日期"
              value-format="YYYY-MM-DD"
              style="width: 100%"
            />
          </el-form-item>
          <div class="form-two">
            <el-form-item label="开始时间" :error="appointmentErrors.startTime">
              <el-time-select
                v-model="appointmentForm.startTime"
                start="08:00"
                step="01:00"
                end="18:00"
                placeholder="开始时间"
                style="width: 100%"
              />
            </el-form-item>
            <el-form-item label="结束时间" :error="appointmentErrors.endTime">
              <el-time-select
                v-model="appointmentForm.endTime"
                start="08:00"
                step="01:00"
                end="18:00"
                placeholder="结束时间"
                style="width: 100%"
              />
            </el-form-item>
          </div>
          <div class="form-two">
            <el-form-item label="配送负责人" :error="appointmentErrors.deliveryName">
              <el-input v-model="appointmentForm.deliveryName" maxlength="30" placeholder="姓名" />
            </el-form-item>
            <el-form-item label="配送联系电话" :error="appointmentErrors.deliveryMobile">
              <el-input
                v-model="appointmentForm.deliveryMobile"
                maxlength="11"
                placeholder="11 位手机号"
              />
            </el-form-item>
          </div>
          <template v-if="Number(fulfillment?.deliveryMode) === 2">
            <div class="form-two">
              <el-form-item label="安装负责人" :error="appointmentErrors.installName">
                <el-input v-model="appointmentForm.installName" maxlength="30" placeholder="姓名" />
              </el-form-item>
              <el-form-item label="安装联系电话" :error="appointmentErrors.installMobile">
                <el-input
                  v-model="appointmentForm.installMobile"
                  maxlength="11"
                  placeholder="11 位手机号"
                />
              </el-form-item>
            </div>
          </template>
          <el-form-item label="改约原因">
            <el-input
              v-model="appointmentForm.changeReason"
              maxlength="255"
              placeholder="首次预约或修改原因"
            />
          </el-form-item>
          <el-form-item label="管理员备注">
            <el-input
              v-model="appointmentForm.adminRemark"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="入户条件、电梯尺寸等内部说明"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="appointmentDrawerVisible = false">取消</el-button>
          <el-button type="primary" :loading="appointmentSaving" @click="submitAppointment">
            保存预约
          </el-button>
        </template>
      </el-drawer>

      <el-dialog
        v-model="completionDialogVisible"
        :title="completionForm.targetStatus === 6 ? '完成配送' : '完成安装'"
        width="min(560px, 94vw)"
      >
        <el-alert
          type="info"
          :closable="false"
          show-icon
          title="完成时间和结果说明均为必填，提交后订单将进入对应待确认状态。"
        />
        <el-form label-position="top" class="dialog-form">
          <el-form-item label="实际完成时间" :error="completionErrors.completedAt">
            <el-date-picker
              v-model="completionForm.completedAt"
              type="datetime"
              placeholder="选择实际完成时间"
              value-format="YYYY-MM-DD HH:mm:ss"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="完成结果说明" :error="completionErrors.completedResult">
            <el-input
              v-model="completionForm.completedResult"
              type="textarea"
              :rows="4"
              maxlength="500"
              show-word-limit
              placeholder="填写配送或安装的实际完成结果"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="completionDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="completionSaving" @click="submitCompletion">
            完成并提交
          </el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="exceptionDialogVisible" title="登记履约异常" width="min(560px, 94vw)">
        <el-alert
          type="warning"
          :closable="false"
          show-icon
          title="异常记录不可覆盖；处理完成后需重新预约或返回安装验收。"
        />
        <el-form label-position="top" class="dialog-form">
          <el-form-item label="异常类型" :error="exceptionErrors.exceptionType">
            <el-select v-model="exceptionForm.exceptionType" style="width: 100%">
              <el-option label="配送延迟" value="配送延迟" />
              <el-option label="安装条件不满足" value="安装条件不满足" />
              <el-option label="商品外观异常" value="商品外观异常" />
              <el-option label="其他履约异常" value="其他履约异常" />
            </el-select>
          </el-form-item>
          <el-form-item label="异常说明" :error="exceptionErrors.exceptionDesc">
            <el-input
              v-model="exceptionForm.exceptionDesc"
              type="textarea"
              :rows="4"
              maxlength="500"
              show-word-limit
              placeholder="说明异常现象和处理方向"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="exceptionDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="exceptionSaving" @click="submitException">
            确认登记
          </el-button>
        </template>
      </el-dialog>
    </template>

    <div v-else-if="!loading" class="empty-state">
      <p>{{ pageError || '订单不存在或加载失败' }}</p>
      <el-button type="primary" @click="loadOrder">重新加载</el-button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { Armchair, CalendarClock, CircleAlert, RefreshCw, RotateCcw } from '@lucide/vue'
import {
  cancelAdminOrder as cancelAdminOrderRequest,
  getAdminOrderDetail,
  reviewAdminOrderCancellation,
} from '@/api/commerce/orders'
import {
  advanceAdminFulfillment,
  createAdminFulfillmentException,
  resolveAdminFulfillmentException,
  saveAdminAppointment,
} from '@/api/commerce/fulfillments'
import { resolveAdminImage } from '@/lib/image'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const reviewing = ref(false)
const pageError = ref('')
const order = ref(null)
const cancelDrawerVisible = ref(false)
const cancelReviewError = ref('')
const cancelReview = reactive({
  approved: true,
  reason: '',
})
const appointmentDrawerVisible = ref(false)
const appointmentSaving = ref(false)
const appointmentErrors = reactive({})
const appointmentForm = reactive({
  appointmentDate: '',
  startTime: '09:00',
  endTime: '11:00',
  deliveryName: '',
  deliveryMobile: '',
  installName: '',
  installMobile: '',
  adminRemark: '',
  changeReason: '',
})
const completionDialogVisible = ref(false)
const completionSaving = ref(false)
const completionErrors = reactive({})
const completionForm = reactive({
  targetStatus: 0,
  completedAt: '',
  completedResult: '',
})
const exceptionDialogVisible = ref(false)
const exceptionSaving = ref(false)
const exceptionErrors = reactive({})
const exceptionForm = reactive({
  exceptionType: '配送延迟',
  exceptionDesc: '',
})

const statusLabels = {
  1: '待支付',
  2: '已支付待履约',
  3: '取消审核中',
  4: '已取消',
  5: '履约中',
  6: '待确认收货',
  7: '待安装验收',
  8: '已完成',
}
const cancelRequestStatusLabels = {
  1: '待审核',
  2: '已通过',
  3: '已拒绝',
  4: '已撤回',
}
const fulfillmentStatusLabels = {
  1: '待安排',
  2: '已预约',
  3: '配送中',
  4: '安装中',
  5: '待安装验收',
  6: '待确认收货',
  7: '已完成',
  8: '履约异常',
}
const deliveryModeLabel = computed(() =>
  Number(order.value?.deliveryMode) === 2 ? '送装一体' : '普通配送',
)
const summary = computed(() => [
  {
    label: '订单金额',
    value: formatMoney(order.value?.payableAmount),
    note: `商品 ${formatMoney(order.value?.productAmount)} + 服务费 ${formatMoney(order.value?.serviceFee)}`,
  },
  {
    label: '商品数量',
    value: `${(order.value?.items || []).reduce(
      (total, item) => total + Number(item.quantity || 0),
      0,
    )} 件`,
    note: '订单商品快照',
  },
  {
    label: '下单时间',
    value: formatDateTime(order.value?.createdAt),
    note: order.value?.paidAt ? `支付于 ${formatDateTime(order.value.paidAt)}` : '尚未支付',
  },
  {
    label: '履约方式',
    value: deliveryModeLabel.value,
    note: statusLabel(order.value?.status),
  },
])
const consumerInitial = computed(() =>
  String(order.value?.nickname || order.value?.receiverName || '客').charAt(0),
)
const canReviewCancel = computed(
  () => Number(order.value?.status) === 3 && Number(order.value?.cancelRequest?.status) === 1,
)
const canAdminCancel = computed(() => Number(order.value?.status) === 2)
const fulfillment = computed(() => order.value?.fulfillment ?? null)
const fulfillmentStatusLabel = computed(
  () => fulfillmentStatusLabels[Number(fulfillment.value?.status)] || '待生成',
)
const currentAppointment = computed(
  () =>
    fulfillment.value?.appointments?.find((appointment) => Number(appointment.status) === 1) ??
    null,
)
const activeException = computed(
  () => fulfillment.value?.exceptions?.find((exception) => Number(exception.status) === 1) ?? null,
)
const fulfillmentActive = computed(
  () => fulfillment.value && ![3, 4].includes(Number(order.value?.status)),
)
const canSchedule = computed(
  () =>
    fulfillmentActive.value &&
    ([1, 2].includes(Number(fulfillment.value?.status)) ||
      (Number(fulfillment.value?.status) === 8 && !activeException.value)),
)
const canStartDelivery = computed(
  () => fulfillmentActive.value && Number(fulfillment.value?.status) === 2,
)
const canStartInstall = computed(
  () =>
    fulfillmentActive.value &&
    Number(fulfillment.value?.deliveryMode) === 2 &&
    Number(fulfillment.value?.status) === 3,
)
const canCompleteDelivery = computed(
  () =>
    fulfillmentActive.value &&
    Number(fulfillment.value?.deliveryMode) === 1 &&
    Number(fulfillment.value?.status) === 3,
)
const canCompleteInstall = computed(
  () =>
    fulfillmentActive.value &&
    Number(fulfillment.value?.deliveryMode) === 2 &&
    Number(fulfillment.value?.status) === 4,
)
const canRegisterException = computed(
  () => fulfillmentActive.value && [2, 3, 4, 5].includes(Number(fulfillment.value?.status)),
)

function fulfillmentTagType(status) {
  if (Number(status) === 7) return 'success'
  if (Number(status) === 8) return 'danger'
  if ([1, 2, 3, 4, 5, 6].includes(Number(status))) return 'warning'
  return 'info'
}

function appointmentStatusLabel(status) {
  if (Number(status) === 1) return '当前有效'
  if (Number(status) === 2) return '历史记录'
  return '已取消'
}

function exceptionStatusLabel(status) {
  if (Number(status) === 1) return '待处理'
  if (Number(status) === 2) return '已处理'
  return '无法履约'
}

function exceptionStageLabel(stage) {
  return (
    {
      1: '已预约',
      2: '配送中',
      3: '安装中',
      4: '安装验收',
    }[Number(stage)] || '履约中'
  )
}

function acceptanceResultLabel(status) {
  if (Number(status) === 2) return '全部通过'
  if (Number(status) === 3) return '存在异常'
  return '待验收'
}

function formatAppointment(appointment) {
  if (!appointment) return '待安排'
  return `${formatDateTime(appointment.appointmentStart)} 至 ${formatDateTime(
    appointment.appointmentEnd,
  )}`
}

function statusLabel(status) {
  return statusLabels[Number(status)] || '状态未知'
}

function statusTagType(status) {
  if (Number(status) === 8) return 'success'
  if (Number(status) === 4) return 'info'
  if ([1, 3, 6, 7].includes(Number(status))) return 'warning'
  return 'primary'
}

function cancelRequestStatusLabel(status) {
  return cancelRequestStatusLabels[Number(status)] || '状态未知'
}

function cancelRequestTagType(status) {
  if (Number(status) === 2) return 'success'
  if (Number(status) === 1) return 'warning'
  if (Number(status) === 3) return 'danger'
  return 'info'
}

function refundSourceLabel(sourceType) {
  return Number(sourceType) === 1 ? '订单取消退款' : '售后退款'
}

function formatMoney(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDateTime(value) {
  return value ? String(value).replace('T', ' ') : '-'
}

function timelineTitle(item) {
  return item.changeReason || statusLabel(item.toStatus)
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

async function loadOrder() {
  loading.value = true
  pageError.value = ''
  try {
    order.value = await getAdminOrderDetail(route.params.orderId)
  } catch (error) {
    order.value = null
    pageError.value = error?.message || '订单详情加载失败'
  } finally {
    loading.value = false
  }
}

function openCancelReview() {
  cancelReview.approved = true
  cancelReview.reason = ''
  cancelReviewError.value = ''
  cancelDrawerVisible.value = true
}

async function submitCancelReview() {
  if (reviewing.value) return
  cancelReviewError.value = ''
  if (!cancelReview.approved && !cancelReview.reason.trim()) {
    cancelReviewError.value = '拒绝取消申请时必须填写审核说明'
    return
  }
  reviewing.value = true
  try {
    order.value = await reviewAdminOrderCancellation({
      requestId: order.value.cancelRequest.requestId,
      approved: cancelReview.approved,
      reviewReason: cancelReview.reason.trim() || null,
    })
    cancelDrawerVisible.value = false
    ElMessage.success(cancelReview.approved ? '取消申请已通过并完成模拟退款' : '取消申请已拒绝')
  } catch (error) {
    pageError.value = error?.message || '取消审核失败'
    ElMessage.error(pageError.value)
    if (Number(error?.status) === 409) {
      await loadOrder()
    }
  } finally {
    reviewing.value = false
  }
}

async function adminCancelOrder() {
  try {
    const { value } = await ElMessageBox.prompt('请输入管理员取消原因', '取消已支付订单', {
      confirmButtonText: '确认取消',
      cancelButtonText: '保留订单',
      inputType: 'textarea',
      inputPlaceholder: '取消原因',
      inputValidator: (value) => Boolean(value?.trim()) || '取消原因不能为空',
    })
    order.value = await cancelAdminOrderRequest({
      orderId: order.value.orderId,
      reason: value.trim(),
    })
    ElMessage.success('订单已取消，库存已回补并完成模拟退款')
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    if (Number(error?.status) === 409) {
      pageError.value = error?.message || '订单状态已变化'
      await loadOrder()
    } else if (error?.message) {
      ElMessage.error(error.message)
    }
  }
}

function clearErrors(target) {
  Object.keys(target).forEach((key) => delete target[key])
}

function openAppointmentDrawer() {
  clearErrors(appointmentErrors)
  Object.assign(appointmentForm, {
    appointmentDate: currentAppointment.value
      ? String(currentAppointment.value.appointmentStart).slice(0, 10)
      : dayjs().add(1, 'day').format('YYYY-MM-DD'),
    startTime: currentAppointment.value
      ? String(currentAppointment.value.appointmentStart).slice(11, 16)
      : '09:00',
    endTime: currentAppointment.value
      ? String(currentAppointment.value.appointmentEnd).slice(11, 16)
      : '11:00',
    deliveryName: fulfillment.value?.deliveryName || '',
    deliveryMobile: fulfillment.value?.deliveryMobile || '',
    installName: fulfillment.value?.installName || '',
    installMobile: fulfillment.value?.installMobile || '',
    adminRemark: fulfillment.value?.adminRemark || '',
    changeReason: currentAppointment.value ? '修改预约' : '首次预约',
  })
  appointmentDrawerVisible.value = true
}

function validateAppointment() {
  clearErrors(appointmentErrors)
  if (!appointmentForm.appointmentDate) {
    appointmentErrors.appointmentDate = '请选择预约日期'
  }
  if (!appointmentForm.startTime) {
    appointmentErrors.startTime = '请选择开始时间'
  }
  if (!appointmentForm.endTime) {
    appointmentErrors.endTime = '请选择结束时间'
  }
  if (!appointmentForm.deliveryName.trim()) {
    appointmentErrors.deliveryName = '请输入配送负责人'
  }
  if (!/^1[3-9]\d{9}$/.test(appointmentForm.deliveryMobile.trim())) {
    appointmentErrors.deliveryMobile = '请输入正确配送联系电话'
  }
  if (Number(fulfillment.value?.deliveryMode) === 2) {
    if (!appointmentForm.installName.trim()) {
      appointmentErrors.installName = '请输入安装负责人'
    }
    if (!/^1[3-9]\d{9}$/.test(appointmentForm.installMobile.trim())) {
      appointmentErrors.installMobile = '请输入正确安装联系电话'
    }
  }
  return Object.keys(appointmentErrors).length === 0
}

async function submitAppointment() {
  if (appointmentSaving.value || !validateAppointment()) return
  const wasScheduled = Boolean(currentAppointment.value)
  appointmentSaving.value = true
  try {
    await saveAdminAppointment({
      fulfillmentId: fulfillment.value.fulfillmentId,
      appointmentDate: appointmentForm.appointmentDate,
      startTime: appointmentForm.startTime,
      endTime: appointmentForm.endTime,
      deliveryName: appointmentForm.deliveryName.trim(),
      deliveryMobile: appointmentForm.deliveryMobile.trim(),
      installName:
        Number(fulfillment.value.deliveryMode) === 2 ? appointmentForm.installName.trim() : null,
      installMobile:
        Number(fulfillment.value.deliveryMode) === 2 ? appointmentForm.installMobile.trim() : null,
      adminRemark: appointmentForm.adminRemark.trim() || null,
      changeReason: appointmentForm.changeReason.trim() || null,
    })
    appointmentDrawerVisible.value = false
    await loadOrder()
    ElMessage.success(wasScheduled ? '预约已更新' : '履约已安排')
  } catch (error) {
    pageError.value = error?.message || '履约预约保存失败'
    if (Number(error?.status) === 409) await loadOrder()
  } finally {
    appointmentSaving.value = false
  }
}

async function startFulfillment(targetStatus) {
  try {
    await advanceAdminFulfillment({
      fulfillmentId: fulfillment.value.fulfillmentId,
      targetStatus,
    })
    await loadOrder()
    ElMessage.success(targetStatus === 3 ? '已开始配送' : '已开始安装')
  } catch (error) {
    pageError.value = error?.message || '履约状态推进失败'
    if (Number(error?.status) === 409) await loadOrder()
  }
}

function openCompletionDialog(targetStatus) {
  clearErrors(completionErrors)
  Object.assign(completionForm, {
    targetStatus,
    completedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    completedResult: '',
  })
  completionDialogVisible.value = true
}

async function submitCompletion() {
  clearErrors(completionErrors)
  if (!completionForm.completedAt) {
    completionErrors.completedAt = '请选择实际完成时间'
  }
  if (!completionForm.completedResult.trim()) {
    completionErrors.completedResult = '请填写完成结果说明'
  }
  if (Object.keys(completionErrors).length) return
  completionSaving.value = true
  try {
    await advanceAdminFulfillment({
      fulfillmentId: fulfillment.value.fulfillmentId,
      targetStatus: completionForm.targetStatus,
      completedAt: completionForm.completedAt,
      completedResult: completionForm.completedResult.trim(),
    })
    completionDialogVisible.value = false
    await loadOrder()
    ElMessage.success(
      completionForm.targetStatus === 6
        ? '配送完成，等待消费者确认收货'
        : '安装完成，等待消费者验收',
    )
  } catch (error) {
    pageError.value = error?.message || '完成结果提交失败'
    if (Number(error?.status) === 409) await loadOrder()
  } finally {
    completionSaving.value = false
  }
}

function openExceptionDialog() {
  clearErrors(exceptionErrors)
  Object.assign(exceptionForm, {
    exceptionType: '配送延迟',
    exceptionDesc: '',
  })
  exceptionDialogVisible.value = true
}

async function submitException() {
  clearErrors(exceptionErrors)
  if (!exceptionForm.exceptionType) {
    exceptionErrors.exceptionType = '请选择异常类型'
  }
  if (!exceptionForm.exceptionDesc.trim()) {
    exceptionErrors.exceptionDesc = '请填写异常说明'
  }
  if (Object.keys(exceptionErrors).length) return
  exceptionSaving.value = true
  try {
    await createAdminFulfillmentException({
      fulfillmentId: fulfillment.value.fulfillmentId,
      exceptionType: exceptionForm.exceptionType,
      exceptionDesc: exceptionForm.exceptionDesc.trim(),
    })
    exceptionDialogVisible.value = false
    await loadOrder()
    ElMessage.success('履约异常已登记')
  } catch (error) {
    pageError.value = error?.message || '履约异常登记失败'
    if (Number(error?.status) === 409) await loadOrder()
  } finally {
    exceptionSaving.value = false
  }
}

async function resolveException() {
  if (!activeException.value) return
  try {
    const exceptionStage = Number(activeException.value.exceptionStage)
    const { value } = await ElMessageBox.prompt(
      '请填写异常处理说明',
      exceptionStage === 4 ? '处理安装验收异常' : '处理履约异常',
      {
        confirmButtonText: '确认处理',
        cancelButtonText: '取消',
        inputType: 'textarea',
        inputValidator: (value) => Boolean(value?.trim()) || '处理说明不能为空',
      },
    )
    await resolveAdminFulfillmentException({
      exceptionId: activeException.value.exceptionId,
      targetStatus: exceptionStage === 4 ? 5 : 1,
      resolutionDesc: value.trim(),
    })
    await loadOrder()
    ElMessage.success(
      exceptionStage === 4 ? '异常已处理，返回待安装验收' : '异常已处理，请重新安排预约',
    )
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    pageError.value = error?.message || '履约异常处理失败'
    if (Number(error?.status) === 409) await loadOrder()
  }
}

onMounted(loadOrder)
</script>

<style scoped>
.order-detail {
  width: 100%;
}

.detail-meta-line {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #5f544a;
  font-size: 12px;
}

.page-error {
  padding: 12px 14px;
  color: #9a4438;
  background: #f8ece9;
  border: 1px solid #eed3cd;
  border-radius: 6px;
  font-size: 12px;
}

.order-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.summary-item {
  display: grid;
  gap: 5px;
  min-width: 0;
  padding: 16px 18px;
  background: #fbf8f4;
}

.summary-item span,
.summary-item small {
  color: #6f6257;
  font-size: 11px;
}

.summary-item strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 20px;
  font-weight: 580;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(300px, 0.7fr);
  gap: 16px;
}

.detail-main,
.detail-side {
  display: grid;
  align-content: start;
  gap: 16px;
  min-width: 0;
}

.order-items {
  display: grid;
}

.order-item {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 12px;
  padding: 12px 0;
}

.order-item + .order-item {
  border-top: 1px solid #ece5df;
}

.order-item-image {
  display: inline-grid;
  flex: 0 0 52px;
  width: 52px;
  height: 44px;
  overflow: hidden;
  place-items: center;
  color: #7a563d;
  background: #f0ebe6;
  border-radius: 6px;
}

.order-item-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.order-item-copy {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.order-item-copy strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-item-copy small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-item-price {
  flex: 0 0 auto;
  margin-left: auto;
  color: #5f544a;
  font-size: 12px;
  white-space: nowrap;
}

.info-columns {
  display: grid;
  grid-template-columns: 1.3fr 0.8fr;
  gap: 28px;
}

.info-block h3 {
  margin-bottom: 9px;
  color: #2d2318;
  font-size: 12px;
  font-weight: 600;
}

.info-block p {
  color: #675b50;
  font-size: 12px;
  line-height: 1.8;
}

.amounts p {
  display: flex;
  justify-content: space-between;
  gap: 20px;
}

.amounts strong {
  color: #2d2318;
  font-weight: 580;
}

.amounts .total {
  padding-top: 12px;
  border-top: 1px solid #ece5df;
  color: #2d2318;
  font-size: 14px;
}

.amounts .total strong {
  color: #7a563d;
  font-size: 20px;
}

.cancel-request {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.cancel-request span {
  color: #6f6257;
  font-size: 11px;
}

.cancel-request p {
  margin-top: 5px;
  color: #3f352c;
  font-size: 12px;
  line-height: 1.7;
}

.refund-list {
  display: grid;
}

.refund-list article {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  gap: 16px;
  align-items: center;
  padding: 14px 18px;
}

.refund-list article + article {
  border-top: 1px solid #ece5df;
}

.refund-list article > div:first-child {
  display: grid;
  gap: 3px;
}

.refund-list strong {
  color: #3f352c;
  font-size: 12px;
}

.refund-list small,
.refund-amounts span {
  color: #6f6257;
  font-size: 10px;
}

.refund-amounts {
  display: flex;
  gap: 10px;
}

.fulfillment-admin-panel {
  display: grid;
  gap: 16px;
}

.fulfillment-admin-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  overflow: hidden;
  background: #e9e1d9;
}

.fulfillment-admin-grid > div {
  min-width: 0;
  padding: 14px;
  background: #fbf8f4;
}

.fulfillment-admin-grid span,
.fulfillment-admin-grid strong {
  display: block;
}

.fulfillment-admin-grid span {
  color: #6f6257;
  font-size: 10px;
}

.fulfillment-admin-grid strong {
  overflow: hidden;
  margin-top: 5px;
  color: #3f352c;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fulfillment-admin-grid small {
  margin-left: 6px;
  color: #6f6257;
  font-size: 10px;
  font-weight: 400;
}

.fulfillment-admin-note,
.fulfillment-exception-alert {
  padding: 13px 14px;
  background: #f7f2ed;
}

.fulfillment-admin-note span,
.fulfillment-admin-note p {
  color: #675b50;
  font-size: 11px;
  line-height: 1.7;
}

.fulfillment-admin-note p {
  margin-top: 4px;
  color: #3f352c;
}

.fulfillment-exception-alert {
  display: flex;
  gap: 10px;
  color: #8a603e;
  background: #f8f0e4;
}

.fulfillment-exception-alert strong {
  font-size: 11px;
}

.fulfillment-exception-alert p {
  margin-top: 4px;
  color: #675b50;
  font-size: 11px;
  line-height: 1.6;
}

.fulfillment-admin-history {
  border-top: 1px solid #ece5df;
}

.fulfillment-admin-history-title {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-block: 12px;
  color: #7a563d;
}

.fulfillment-admin-history-title strong {
  font-size: 11px;
}

.fulfillment-admin-history article {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding-block: 12px;
  border-top: 1px solid #ece5df;
}

.fulfillment-admin-history article > div {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.fulfillment-admin-history article strong {
  color: #3f352c;
  font-size: 11px;
}

.fulfillment-admin-history article small {
  color: #6f6257;
  font-size: 10px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.fulfillment-admin-history article .el-tag {
  flex: 0 0 auto;
}

.form-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.dialog-form {
  margin-top: 18px;
}

.customer-card {
  display: flex;
  align-items: center;
  gap: 10px;
}

.customer-avatar {
  display: inline-grid;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
  place-items: center;
  color: #fbf8f4;
  background: #3f6a55;
  border-radius: 50%;
  font-weight: 600;
}

.customer-card div {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.customer-card strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.customer-card small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.customer-card .el-button {
  margin-left: auto;
}

.payment-card {
  display: grid;
  gap: 6px;
}

.payment-card span,
.payment-card small {
  color: #6f6257;
  font-size: 11px;
}

.payment-card strong {
  color: #2d2318;
  font-size: 22px;
}

.timeline {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline li {
  position: relative;
  display: flex;
  min-height: 68px;
  gap: 12px;
}

.timeline li:not(:last-child)::before {
  position: absolute;
  top: 13px;
  bottom: 0;
  left: 5px;
  width: 1px;
  background: #ddd3c9;
  content: '';
}

.timeline-dot {
  z-index: 1;
  flex: 0 0 11px;
  width: 11px;
  height: 11px;
  margin-top: 4px;
  border: 2px solid #cfc3b8;
  border-radius: 50%;
  background: #fbf8f4;
}

.timeline-dot.is-success {
  border-color: #3f6a55;
  background: #3f6a55;
}

.timeline li div {
  display: grid;
  align-content: start;
  gap: 3px;
}

.timeline strong {
  color: #3f352c;
  font-size: 12px;
  font-weight: 600;
}

.timeline small,
.empty-copy {
  color: #6f6257;
  font-size: 11px;
}

.drawer-form {
  margin-top: 18px;
}

.empty-state {
  display: grid;
  min-height: 360px;
  place-items: center;
  align-content: center;
  gap: 14px;
  color: #6f6257;
}

@media (max-width: 1100px) {
  .detail-layout {
    grid-template-columns: 1fr;
  }

  .order-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .order-summary-grid,
  .info-columns,
  .cancel-request,
  .fulfillment-admin-grid,
  .form-two {
    grid-template-columns: 1fr;
  }

  .detail-meta-line {
    align-items: flex-start;
    flex-direction: column;
  }

  .refund-list article {
    grid-template-columns: 1fr auto;
  }

  .refund-amounts {
    grid-column: 1 / -1;
  }
}
</style>
