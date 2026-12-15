<script setup>
import { onMounted, reactive, ref } from 'vue'
import { RefreshCw, RotateCcw, Search } from '@lucide/vue'
import { getAdminAfterSales } from '@/api/trade/aftersales'

const query = reactive({ keyword: '', status: '', type: '' })
const records = ref([])
const loading = ref(false)

onMounted(loadRecords)

async function loadRecords() {
  loading.value = true
  try {
    records.value = (await getAdminAfterSales({
      keyword: query.keyword.trim() || undefined,
      status: query.status === '' ? undefined : query.status,
      type: query.type === '' ? undefined : query.type,
    })) || []
  } catch (error) {
    ElMessage.error(error?.message || '售后记录加载失败')
  } finally {
    loading.value = false
  }
}

async function refreshTable() {
  await loadRecords()
  ElMessage.success('售后列表已刷新')
}

function resetQuery() {
  Object.assign(query, { keyword: '', status: '', type: '' })
  loadRecords()
}

function statusType(status) {
  return {
    1: 'warning',
    2: 'primary',
    3: 'success',
    4: 'danger',
    5: 'info',
  }[status]
}

function amountText(value) {
  return value == null ? '待退款' : `¥${Number(value).toFixed(2)}`
}
</script>

<template>
  <div class="admin-page">
    <section class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        clearable
        class="keyword-input"
        placeholder="搜索售后单或原因"
        @keyup.enter="loadRecords"
      >
        <template #prefix><Search :size="16" /></template>
      </el-input>
      <el-select v-model="query.type" clearable class="type-select" placeholder="全部类型">
        <el-option label="整单取消" :value="1" />
        <el-option label="商品行退货" :value="2" />
      </el-select>
      <el-select v-model="query.status" clearable class="status-select" placeholder="全部状态">
        <el-option label="待审核" :value="1" />
        <el-option label="待退款" :value="2" />
        <el-option label="已完成" :value="3" />
        <el-option label="已拒绝" :value="4" />
        <el-option label="已撤回" :value="5" />
      </el-select>
      <el-button type="primary" @click="loadRecords">查询</el-button>
      <el-button @click="resetQuery">重置</el-button>
    </section>

    <section class="admin-panel">
      <header class="admin-panel-head">
        <div>
          <h2>售后申请</h2>
          <span>共 {{ records.length }} 条售后记录</span>
        </div>
        <el-button :loading="loading" @click="refreshTable">
          <RefreshCw :size="15" />
          刷新
        </el-button>
      </header>

      <el-table v-loading="loading" :data="records" stripe row-key="id">
        <el-table-column label="售后单" min-width="220">
          <template #default="{ row }">
            <div class="after-no">
              <span><RotateCcw :size="16" /></span>
              <div>
                <strong>{{ row.afterSaleNo }}</strong>
                <small>{{ row.appliedAt }}</small>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="orderNo" label="关联订单" min-width="200" />
        <el-table-column label="用户" width="100">
          <template #default="{ row }">#{{ row.userId }}</template>
        </el-table-column>
        <el-table-column prop="afterSaleTypeLabel" label="售后类型" width="120" />
        <el-table-column prop="productName" label="售后商品" min-width="150" />
        <el-table-column label="退款金额" width="120">
          <template #default="{ row }">{{ amountText(row.refundAmount) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ row.statusLabel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <RouterLink class="detail-link" :to="`/admin/aftersales/${row.id}`">
              查看详情
            </RouterLink>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="没有匹配的售后记录" :image-size="72" />
        </template>
      </el-table>

      <footer class="admin-table-footer">
        <span>当前显示 {{ records.length }} 条</span>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.keyword-input {
  width: 300px;
}

.type-select,
.status-select {
  width: 140px;
}

.after-no {
  align-items: center;
  display: flex;
  gap: 10px;
}

.after-no > span {
  align-items: center;
  background: var(--el-color-primary-light-9);
  border-radius: 8px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  height: 36px;
  justify-content: center;
  width: 36px;
}

.after-no strong,
.after-no small {
  display: block;
}

.after-no strong {
  font-size: 12px;
}

.after-no small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

.detail-link {
  color: var(--el-color-primary-dark-2);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}
</style>
