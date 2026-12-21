<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <el-form :model="query" label-position="top" @submit.prevent="runQuery">
          <div class="query-grid">
            <el-form-item label="用户名或手机号">
              <el-input
                v-model.trim="query.keyword"
                clearable
                placeholder="请输入用户名、昵称或手机号"
                :prefix-icon="Search"
                @keyup.enter="runQuery"
              />
            </el-form-item>
            <el-form-item label="账号状态">
              <el-select v-model="query.status" placeholder="全部状态" clearable>
                <el-option label="启用" :value="1" />
                <el-option label="停用" :value="2" />
              </el-select>
            </el-form-item>
            <el-form-item label="注册时间">
              <el-date-picker
                v-model="query.dateRange"
                type="daterange"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                range-separator="至"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
            <div class="query-actions">
              <el-button type="primary" :icon="Search" :loading="loading" @click="runQuery">
                查询
              </el-button>
              <el-button :icon="RotateCcw" @click="resetQuery">重置</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>消费者账号</h2>
        <el-tooltip content="刷新列表" placement="bottom">
          <el-button
            :icon="RefreshCw"
            circle
            aria-label="刷新消费者列表"
            :loading="loading"
            @click="loadConsumers"
          />
        </el-tooltip>
      </header>

      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="consumers"
          row-key="userId"
          empty-text="暂无消费者账号"
          @row-click="openDetails"
        >
          <el-table-column prop="username" label="用户名" min-width="190">
            <template #default="{ row }">
              <span class="consumer-cell">
                <span class="consumer-avatar">{{ displayInitial(row.nickname, row.username) }}</span>
                <span>
                  <strong>{{ row.username }}</strong>
                  <small>{{ row.nickname }}</small>
                </span>
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="mobile" label="手机号" min-width="140" />
          <el-table-column prop="nickname" label="昵称" min-width="160" show-overflow-tooltip />
          <el-table-column label="业务概况" min-width="230">
            <template #default="{ row }">
              <span class="business-summary">
                <span>订单 {{ row.orderCount }}</span>
                <span>售后 {{ row.afterSaleCount }}</span>
                <span>评价 {{ row.reviewCount }}</span>
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="registeredAt" label="注册时间" min-width="178" />
          <el-table-column label="状态" width="96" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="plain">
                {{ row.status === 1 ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right" align="center">
            <template #default="{ row }">
              <span class="inline-actions" @click.stop>
                <el-button link type="primary" :icon="Eye" @click="openDetails(row)">
                  查看
                </el-button>
                <el-button
                  link
                  :type="row.status === 1 ? 'danger' : 'success'"
                  @click="openStatusDialog(row)"
                >
                  {{ row.status === 1 ? '停用' : '启用' }}
                </el-button>
              </span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="table-pagination">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="consumers.length"
          :page-size="10"
        />
      </div>
    </section>

    <el-drawer
      v-model="detailDrawer.visible"
      title="消费者详情"
      size="540px"
      class="consumer-drawer"
    >
      <template v-if="detailDrawer.row">
        <div class="consumer-profile">
          <span class="profile-avatar">
            {{ displayInitial(detailDrawer.row.nickname, detailDrawer.row.username) }}
          </span>
          <div>
            <h3>{{ detailDrawer.row.nickname }}</h3>
            <p>@{{ detailDrawer.row.username }}</p>
          </div>
          <el-tag :type="detailDrawer.row.status === 1 ? 'success' : 'info'" effect="plain">
            {{ detailDrawer.row.status === 1 ? '启用' : '停用' }}
          </el-tag>
        </div>

        <div class="record-metrics">
          <div><span>订单</span><strong>{{ detailDrawer.row.orderCount }}</strong></div>
          <div><span>售后</span><strong>{{ detailDrawer.row.afterSaleCount }}</strong></div>
          <div><span>评价</span><strong>{{ detailDrawer.row.reviewCount }}</strong></div>
        </div>

        <dl class="detail-grid">
          <div><dt>手机号</dt><dd>{{ detailDrawer.row.mobile }}</dd></div>
          <div><dt>注册时间</dt><dd>{{ detailDrawer.row.registeredAt }}</dd></div>
          <div><dt>账号状态</dt><dd>{{ detailDrawer.row.status === 1 ? '启用' : '停用' }}</dd></div>
          <div><dt>昵称</dt><dd>{{ detailDrawer.row.nickname }}</dd></div>
          <div class="detail-grid__wide">
            <dt>个人说明</dt>
            <dd>{{ detailDrawer.row.bio || '未填写' }}</dd>
          </div>
          <div class="detail-grid__wide">
            <dt>停用原因</dt>
            <dd>{{ detailDrawer.row.disabledReason || '无' }}</dd>
          </div>
        </dl>

        <p class="privacy-note">
          <ShieldCheck :size="14" />
          管理员仅可查看消费者资料并启停账号，不可查看密码或修改消费者资料。
        </p>
      </template>
    </el-drawer>

    <el-dialog
      v-model="statusDialog.visible"
      :title="statusDialog.row?.status === 1 ? '停用消费者账号' : '启用消费者账号'"
      width="460px"
      align-center
      :close-on-click-modal="false"
      @closed="resetStatusForm"
    >
      <el-form
        v-if="statusDialog.row?.status === 1"
        ref="statusFormRef"
        :model="statusForm"
        :rules="statusRules"
        label-position="top"
      >
        <el-form-item label="停用原因" prop="reason">
          <el-input
            v-model.trim="statusForm.reason"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            placeholder="请填写停用原因"
          />
        </el-form-item>
      </el-form>
      <p v-else class="enable-confirm-text">
        确认启用 <strong>{{ statusDialog.row?.nickname }}</strong> 的消费者账号吗？
      </p>

      <template #footer>
        <el-button @click="statusDialog.visible = false">取消</el-button>
        <el-button
          :type="statusDialog.row?.status === 1 ? 'danger' : 'primary'"
          :loading="statusDialog.submitting"
          @click="confirmStatusChange"
        >
          确认{{ statusDialog.row?.status === 1 ? '停用' : '启用' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import {
  getConsumerDetail,
  listConsumers,
  updateConsumerStatus,
} from '@/api/account/consumers'
import {
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
} from '@lucide/vue'

const loading = ref(false)
const consumers = ref([])
const statusFormRef = ref()

const query = reactive({
  keyword: '',
  status: '',
  dateRange: [],
})

const detailDrawer = reactive({
  visible: false,
  row: null,
})

const statusDialog = reactive({
  visible: false,
  submitting: false,
  row: null,
})
const statusForm = reactive({
  reason: '',
})
const statusRules = {
  reason: [
    { required: true, message: '请填写停用原因', trigger: 'blur' },
    { min: 2, message: '停用原因至少填写 2 个字符', trigger: 'blur' },
  ],
}

function normalizeConsumer(item) {
  return {
    ...item,
    nickname: item.nickname || '未设置昵称',
    bio: item.bio || '',
    disabledReason: item.disabledReason || '',
  }
}

async function loadConsumers() {
  loading.value = true
  try {
    const result = await listConsumers({
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
      startDate: query.dateRange?.[0] || undefined,
      endDate: query.dateRange?.[1] || undefined,
    })
    consumers.value = result.map(normalizeConsumer)
  } catch (error) {
    ElMessage.error(error?.message || '消费者列表加载失败')
  } finally {
    loading.value = false
  }
}

function runQuery() {
  loadConsumers()
}

function resetQuery() {
  query.keyword = ''
  query.status = ''
  query.dateRange = []
  loadConsumers()
}

async function refreshList() {
  await loadConsumers()
}

async function openDetails(row) {
  try {
    const result = await getConsumerDetail(row.userId)
    detailDrawer.row = normalizeConsumer(result)
    detailDrawer.visible = true
  } catch (error) {
    ElMessage.error(error?.message || '消费者详情加载失败')
  }
}

function openStatusDialog(row) {
  statusDialog.row = row
  statusForm.reason = ''
  statusDialog.visible = true
}

function resetStatusForm() {
  statusForm.reason = ''
  statusFormRef.value?.clearValidate()
}

async function confirmStatusChange() {
  const row = statusDialog.row
  if (!row || statusDialog.submitting) return

  if (row.status === 1) {
    try {
      await statusFormRef.value?.validate()
    } catch {
      return
    }
  }

  const targetStatus = row.status === 1 ? 2 : 1
  statusDialog.submitting = true
  try {
    await updateConsumerStatus({
      userId: row.userId,
      status: targetStatus,
      reason: targetStatus === 2 ? statusForm.reason : null,
    })
    statusDialog.visible = false
    ElMessage.success(targetStatus === 1 ? '消费者账号已启用' : '消费者账号已停用')
    await loadConsumers()
    if (detailDrawer.row?.userId === row.userId) {
      detailDrawer.row = consumers.value.find((item) => item.userId === row.userId) || null
    }
  } catch (error) {
    ElMessage.error(error?.message || '消费者状态更新失败')
  } finally {
    statusDialog.submitting = false
  }
}

function displayInitial(nickname, username) {
  const value = nickname && nickname !== '未设置昵称' ? nickname : username
  return (value || '客').charAt(0)
}

onMounted(loadConsumers)
</script>

<style scoped>
.consumer-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.consumer-avatar,
.profile-avatar {
  display: inline-grid;
  place-items: center;
  flex: 0 0 30px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  color: #fbf8f4;
  background: #3f6a55;
  font-size: 12px;
  font-weight: 650;
}

.consumer-cell > span:last-child {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.consumer-cell strong {
  color: #2d2318;
  font-size: 12px;
}

.consumer-cell small {
  color: #665a50;
  font-size: 11px;
}

.business-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.business-summary span {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  color: #6b5f54;
  background: #f0ebe6;
  font-size: 11px;
  white-space: nowrap;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

:deep(.el-table__row) {
  cursor: pointer;
}

.consumer-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 2px 2px 20px;
}

.profile-avatar {
  width: 46px;
  height: 46px;
  font-size: 17px;
}

.consumer-profile > div {
  min-width: 0;
}

.consumer-profile h3 {
  color: #2d2318;
  font-size: 17px;
  font-weight: 650;
}

.consumer-profile p {
  margin-top: 2px;
  color: #665a50;
  font-size: 12px;
}

.consumer-profile .el-tag {
  margin-left: auto;
}

.record-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.record-metrics > div {
  padding: 14px;
  border-radius: 7px;
  background: #f4f0ec;
}

.record-metrics span {
  display: block;
  color: #81756a;
  font-size: 11px;
}

.record-metrics strong {
  display: block;
  margin-top: 5px;
  color: #2d2318;
  font-size: 24px;
  font-weight: 680;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  overflow: hidden;
  border: 1px solid #e7dfd7;
  border-radius: 8px;
  background: #e7dfd7;
}

.detail-grid > div {
  min-width: 0;
  padding: 13px 14px;
  background: #fbf8f4;
}

.detail-grid__wide {
  grid-column: 1 / -1;
}

.detail-grid dt {
  color: #675b50;
  font-size: 11px;
}

.detail-grid dd {
  margin-top: 4px;
  overflow-wrap: anywhere;
  color: #3f352c;
  font-size: 12px;
  line-height: 1.65;
}

.privacy-note {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 16px;
  padding: 10px 12px;
  border-radius: 7px;
  color: #73675c;
  background: #f4f0ec;
  font-size: 12px;
  line-height: 1.65;
}

.enable-confirm-text {
  padding: 12px 0;
  color: #5c5046;
  font-size: 14px;
}

@media (max-width: 720px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .record-metrics {
    grid-template-columns: 1fr;
  }

  .detail-grid__wide {
    grid-column: auto;
  }
}
</style>
