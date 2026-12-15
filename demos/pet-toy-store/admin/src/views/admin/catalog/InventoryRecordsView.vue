<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RefreshCw, Search, SlidersHorizontal } from '@lucide/vue'
import {
  adjustSkuStock,
  getInventoryRecords,
  getInventorySkus,
} from '@/api/catalog/inventory'

const records = ref([])
const stockMap = ref(new Map())
const changeTypes = { 订单扣减: 1, 取消释放: 2, 管理员补货: 3, 管理员修正: 4 }

const query = reactive({ keyword: '', type: 'ALL' })
const applied = reactive({ keyword: '', type: 'ALL' })
const drawerOpen = ref(false)
const selectedRecord = ref(null)
const targetStock = ref(0)
const reason = ref('')
const reasonError = ref('')
const refreshLoading = ref(false)

const filteredRecords = computed(() =>
  records.value.filter((record) => {
    const keyword = applied.keyword.trim()
    const matchesKeyword =
      !keyword || record.sku.includes(keyword) || record.product.includes(keyword)
    const matchesType = applied.type === 'ALL' || record.type === applied.type
    return matchesKeyword && matchesType
  }),
)
const selectedCurrentStock = computed(() =>
  selectedRecord.value
    ? stockMap.value.get(String(selectedRecord.value.skuId))?.stock ??
      selectedRecord.value.current
    : 0,
)

async function loadInventory() {
  try {
    const [recordList, skuList] = await Promise.all([
      getInventoryRecords({
        keyword: applied.keyword.trim() || undefined,
        changeType: applied.type === 'ALL' ? undefined : changeTypes[applied.type],
      }),
      getInventorySkus({ keyword: applied.keyword.trim() || undefined }),
    ])
    stockMap.value = new Map(skuList.map((item) => [String(item.skuId), item]))
    records.value = recordList.map((item) => ({
      id: item.id,
      no: item.recordNo,
      skuId: item.skuId,
      sku: item.skuNo,
      product: item.productName,
      spec: item.specText,
      current: stockMap.value.get(String(item.skuId))?.stock ?? item.afterStock,
      before: item.beforeStock,
      after: item.afterStock,
      type: item.changeTypeLabel,
      orderNo: item.relatedOrderId || '-',
      reason: item.reason || '-',
      operator: item.operatorId ? `#${item.operatorId}` : '系统',
      time: item.createdAt,
    }))
  } catch (error) {
    ElMessage.error(error?.message || '库存数据加载失败')
  }
}

function applyQuery() {
  applied.keyword = query.keyword
  applied.type = query.type
  loadInventory()
}

function resetQuery() {
  query.keyword = ''
  query.type = 'ALL'
  applyQuery()
}

async function refreshTable() {
  refreshLoading.value = true
  try {
    await loadInventory()
    ElMessage.success('库存流水已刷新')
  } finally {
    refreshLoading.value = false
  }
}

function openAdjust(record) {
  selectedRecord.value = record
  targetStock.value = stockMap.value.get(String(record.skuId))?.stock ?? record.current
  reason.value = ''
  reasonError.value = ''
  drawerOpen.value = true
}

async function saveAdjustment() {
  if (!reason.value.trim()) {
    reasonError.value = '请填写库存调整原因'
    return
  }
  if (!selectedRecord.value) return
  try {
    await adjustSkuStock(selectedRecord.value.skuId, {
      targetStock: targetStock.value,
      reason: reason.value.trim(),
    })
    drawerOpen.value = false
    await loadInventory()
    ElMessage.success('库存已调整并生成流水')
  } catch (error) {
    reasonError.value = error?.message || '库存调整失败'
  }
}

onMounted(loadInventory)
</script>

<template>
  <div class="admin-page">
    <section class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        clearable
        class="keyword-input"
        placeholder="搜索 SKU 或商品名称"
        @keyup.enter="applyQuery"
      >
        <template #prefix>
          <Search :size="16" aria-hidden="true" />
        </template>
      </el-input>
      <el-select v-model="query.type" class="type-select">
        <el-option label="全部类型" value="ALL" />
        <el-option label="订单扣减" value="订单扣减" />
        <el-option label="管理员补货" value="管理员补货" />
        <el-option label="管理员修正" value="管理员修正" />
      </el-select>
      <el-button type="primary" @click="applyQuery">查询</el-button>
      <el-button @click="resetQuery">重置</el-button>
    </section>

    <section class="admin-panel">
      <header class="admin-panel-head">
        <div>
          <h2>库存变动明细</h2>
          <span>追踪库存变动与调整原因</span>
        </div>
        <el-button :loading="refreshLoading" @click="refreshTable">
          <RefreshCw :size="15" aria-hidden="true" />
          刷新
        </el-button>
      </header>

      <el-table :data="filteredRecords" stripe row-key="id">
        <el-table-column prop="sku" label="SKU" min-width="140" />
        <el-table-column prop="product" label="商品" min-width="150" />
        <el-table-column prop="spec" label="规格" min-width="170" />
        <el-table-column label="当前库存" width="110">
          <template #default="{ row }">
            <span :class="{ 'danger-stock': row.current <= 5 }">{{ row.current }}</span>
          </template>
        </el-table-column>
        <el-table-column label="变动" width="110">
          <template #default="{ row }">{{ row.before }} → {{ row.after }}</template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="120" />
        <el-table-column prop="orderNo" label="关联订单" min-width="160" />
        <el-table-column prop="reason" label="原因" min-width="160" />
        <el-table-column prop="operator" label="操作人" width="100" />
        <el-table-column prop="time" label="时间" min-width="170" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click="openAdjust(row)">
              <SlidersHorizontal :size="14" aria-hidden="true" />
              调整
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="没有匹配的库存流水" :image-size="72" />
        </template>
      </el-table>

      <footer class="admin-table-footer">
        <span>当前显示 {{ filteredRecords.length }} 条</span>
        <el-pagination layout="prev, pager, next" :total="filteredRecords.length" :page-size="10" />
      </footer>
    </section>

    <el-drawer v-model="drawerOpen" title="调整库存" size="420px" append-to-body>
      <div v-if="selectedRecord" class="adjust-summary">
        <strong>{{ selectedRecord.product }}</strong>
        <span>{{ selectedRecord.sku }} · {{ selectedRecord.spec }}</span>
        <small>当前库存 {{ selectedCurrentStock }}</small>
      </div>
      <el-form label-position="top" class="adjust-form">
        <el-form-item label="调整后库存">
          <el-input-number v-model="targetStock" :min="0" controls-position="right" />
        </el-form-item>
        <el-form-item label="调整原因" :error="reasonError">
          <el-input v-model="reason" type="textarea" :rows="4" maxlength="100" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="drawerOpen = false">取消</el-button>
        <el-button type="primary" @click="saveAdjustment">确认调整</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.keyword-input {
  width: 280px;
}

.type-select {
  width: 160px;
}

.danger-stock {
  color: #8e3028;
  font-weight: 700;
}

.adjust-summary {
  background: var(--admin-page-bg);
  border-radius: 9px;
  display: grid;
  gap: 4px;
  margin-bottom: 18px;
  padding: 14px;
}

.adjust-summary strong {
  font-size: 15px;
}

.adjust-summary span,
.adjust-summary small {
  color: var(--admin-text-secondary);
  font-size: 11px;
}

.adjust-form :deep(.el-input-number) {
  width: 100%;
}
</style>
