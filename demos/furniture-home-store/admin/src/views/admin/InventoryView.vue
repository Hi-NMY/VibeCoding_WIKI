<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <div class="inventory-filter">
          <el-input v-model.trim="query.keyword" clearable placeholder="搜索商品或 SKU 编码" :prefix-icon="Search" />
          <el-select v-model="query.warning" clearable placeholder="全部库存状态">
            <el-option label="低库存" value="warning" /><el-option label="库存正常" value="normal" />
          </el-select>
          <el-button type="primary" :icon="Search" :loading="loading" @click="loadInventory">查询</el-button>
          <el-button :icon="RotateCcw" @click="resetFilter">重置</el-button>
        </div>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <div class="heading-actions"><h2>SKU 库存</h2><span class="muted-text">可用库存 = 账面库存 - 锁定库存</span></div>
        <el-tooltip content="刷新库存" placement="bottom"><el-button :icon="RefreshCw" circle aria-label="刷新库存" :loading="loading" @click="loadInventory" /></el-tooltip>
      </header>
      <div class="table-wrap">
        <el-table v-loading="loading" :data="stockItems" row-key="skuId">
          <el-table-column label="商品 / SKU" min-width="256">
            <template #default="{ row }">
              <div class="sku-cell">
                <span class="sku-thumb">
                  <img
                    v-if="row.imageUrl"
                    v-image-state
                    :src="row.imageUrl"
                    alt=""
                    loading="lazy"
                  />
                  <Armchair v-else :size="19" />
                </span>
                <div><strong>{{ row.productName }}</strong><small>{{ row.skuCode }}</small></div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="onHandQuantity" label="账面库存" width="100" align="right" />
          <el-table-column prop="lockedQuantity" label="锁定库存" width="100" align="right" />
          <el-table-column prop="availableQuantity" label="可用库存" width="100" align="right">
            <template #default="{ row }"><span :class="{ warning: row.lowStock }">{{ row.availableQuantity }}</span></template>
          </el-table-column>
          <el-table-column prop="warningThreshold" label="预警阈值" width="100" align="right" />
          <el-table-column label="状态" width="100"><template #default="{ row }"><span class="stock-state" :class="{ warning: row.lowStock }">{{ row.lowStock ? '低库存' : '正常' }}</span></template></el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="152" />
          <el-table-column label="操作" width="228" fixed="right">
            <template #default="{ row }">
              <div class="inline-actions">
                <el-button link type="primary" @click="openAdjust(row)">调整库存</el-button>
                <el-button link @click="openThreshold(row)">设置阈值</el-button>
                <el-button link @click="viewRecords(row)">流水</el-button>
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
          @current-change="loadInventory"
        />
      </div>
    </section>

    <el-dialog v-model="adjustDialog.visible" title="调整库存" width="480px" align-center>
      <el-form ref="adjustFormRef" :model="adjustDialog.form" :rules="adjustRules" label-position="top">
        <p class="dialog-context">{{ adjustDialog.row?.productName }} · {{ adjustDialog.row?.skuCode }}</p>
        <div class="stock-now"><span>当前账面库存<strong>{{ adjustDialog.row?.onHandQuantity }}</strong></span><span>锁定库存<strong>{{ adjustDialog.row?.lockedQuantity }}</strong></span></div>
        <el-form-item label="调整后账面库存" prop="afterOnHand">
          <el-input-number v-model="adjustDialog.form.afterOnHand" :min="0" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="调整原因" prop="reason"><el-input v-model="adjustDialog.form.reason" type="textarea" :rows="3" maxlength="200" show-word-limit /></el-form-item>
      </el-form>
      <template #footer><el-button @click="adjustDialog.visible = false">取消</el-button><el-button type="primary" @click="saveAdjustment">确认调整</el-button></template>
    </el-dialog>

    <el-dialog v-model="thresholdDialog.visible" title="设置预警阈值" width="430px" align-center>
      <p class="dialog-context">{{ thresholdDialog.row?.productName }} · {{ thresholdDialog.row?.skuCode }}</p>
      <el-form label-position="top"><el-form-item label="低库存预警阈值"><el-input-number v-model="thresholdDialog.value" :min="0" controls-position="right" style="width: 100%" /><p class="field-note">阈值为 0 表示关闭该 SKU 的库存预警。</p></el-form-item></el-form>
      <template #footer><el-button @click="thresholdDialog.visible = false">取消</el-button><el-button type="primary" @click="saveThreshold">保存阈值</el-button></template>
    </el-dialog>

    <el-dialog v-model="recordsDialog.visible" title="库存流水" width="760px" align-center>
      <p class="dialog-context">{{ recordsDialog.row?.productName }} · {{ recordsDialog.row?.skuCode }}</p>
      <el-table v-loading="recordsDialog.loading" :data="recordsDialog.items" row-key="recordId" max-height="440">
        <el-table-column prop="recordType" label="类型" width="116">
          <template #default="{ row }">{{ recordTypeText(row.recordType) }}</template>
        </el-table-column>
        <el-table-column prop="changeQuantity" label="变更数量" width="100" align="right" />
        <el-table-column label="账面变化" min-width="120">
          <template #default="{ row }">{{ row.beforeOnHand }} → {{ row.afterOnHand }}</template>
        </el-table-column>
        <el-table-column label="锁定变化" min-width="120">
          <template #default="{ row }">{{ row.beforeLocked }} → {{ row.afterLocked }}</template>
        </el-table-column>
        <el-table-column prop="remark" label="说明" min-width="160" show-overflow-tooltip />
        <el-table-column prop="createdAt" label="时间" min-width="166" />
      </el-table>
      <template #footer><el-button @click="recordsDialog.visible = false">关闭</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Armchair, RefreshCw, RotateCcw, Search } from '@lucide/vue'
import {
  adjustInventory,
  listInventory,
  listInventoryRecords,
  updateInventoryThreshold,
} from '@/api/catalog/inventory'
import { resolveAdminImage } from '@/lib/image'

const route = useRoute()
const query = reactive({
  keyword: '',
  warning: String(route.query.lowStockOnly || '') === '1' ? 'warning' : '',
})
const loading = ref(false)
const stockItems = ref([])
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)
const adjustFormRef = ref()
const adjustDialog = reactive({ visible: false, row: null, form: { afterOnHand: 0, reason: '' } })
const thresholdDialog = reactive({ visible: false, row: null, value: 0, saving: false })
const recordsDialog = reactive({ visible: false, row: null, items: [], loading: false })
const adjustRules = {
  afterOnHand: [{ required: true, message: '请输入调整后库存', trigger: 'blur' }],
  reason: [{ required: true, message: '请填写调整原因', trigger: 'blur' }],
}
function normalizeItem(row) {
  return {
    ...row,
    imageUrl: resolveAdminImage(row.imageUrl),
  }
}

async function loadInventory() {
  loading.value = true
  try {
    const result = await listInventory({
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      keyword: query.keyword.trim() || undefined,
      lowStockOnly: query.warning === 'warning' || undefined,
    })
    stockItems.value = (result.content || []).map(normalizeItem)
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    stockItems.value = []
    ElMessage.error(error?.message || '库存列表加载失败')
  } finally {
    loading.value = false
  }
}

function resetFilter() {
  query.keyword = ''
  query.warning = ''
  pageNum.value = 1
  loadInventory()
}

function openAdjust(row) {
  adjustDialog.row = row
  adjustDialog.form = { afterOnHand: row.onHandQuantity, reason: '' }
  adjustDialog.visible = true
}

function openThreshold(row) {
  thresholdDialog.row = row
  thresholdDialog.value = row.warningThreshold
  thresholdDialog.visible = true
}

async function saveAdjustment() {
  try { await adjustFormRef.value?.validate() } catch { return }
  const row = adjustDialog.row
  try {
    await adjustInventory({
      skuId: row.skuId,
      targetOnHandQuantity: adjustDialog.form.afterOnHand,
      reason: adjustDialog.form.reason,
    })
    adjustDialog.visible = false
    ElMessage.success('库存已调整并生成流水')
    await loadInventory()
  } catch (error) {
    ElMessage.error(error?.message || '库存调整失败')
  }
}

async function saveThreshold() {
  thresholdDialog.saving = true
  try {
    await updateInventoryThreshold({
      skuId: thresholdDialog.row.skuId,
      warningThreshold: thresholdDialog.value,
    })
    thresholdDialog.visible = false
    ElMessage.success('预警阈值已保存')
    await loadInventory()
  } catch (error) {
    ElMessage.error(error?.message || '预警阈值保存失败')
  } finally {
    thresholdDialog.saving = false
  }
}

async function viewRecords(row) {
  recordsDialog.visible = true
  recordsDialog.row = row
  recordsDialog.loading = true
  try {
    recordsDialog.items = await listInventoryRecords(row.skuId)
  } catch (error) {
    recordsDialog.items = []
    ElMessage.error(error?.message || '库存流水加载失败')
  } finally {
    recordsDialog.loading = false
  }
}

function recordTypeText(type) {
  return {
    1: '初始入库',
    2: '手工调整',
    3: '订单锁定',
    4: '库存释放',
    5: '支付扣减',
    6: '退货回补',
  }[type] || '其他'
}

onMounted(loadInventory)
</script>

<style scoped>
.inventory-filter { display: grid; grid-template-columns: minmax(260px, 1fr) 200px auto auto; gap: 10px; }
.table-wrap { padding: 0 10px; overflow-x: auto; }
.heading-actions { display: flex; align-items: baseline; gap: 12px; }
.sku-cell { display: flex; align-items: center; gap: 10px; }
.sku-thumb { display: inline-grid; place-items: center; width: 42px; height: 36px; overflow: hidden; color: #7a563d; background: #f0ebe6; border-radius: 6px; }
.sku-thumb img { width: 100%; height: 100%; object-fit: cover; }
.sku-cell div { display: grid; gap: 2px; }
.sku-cell strong { color: #2d2318; font-size: 12px; }
.sku-cell small { color: #6f6257; font-size: 11px; }
.warning { color: #846100; font-weight: 600; }
.stock-state { color: #5f544a; font-size: 12px; }
.stock-state.warning { color: #846100; }
.dialog-context { margin-bottom: 16px; color: #675b50; font-size: 13px; }
.stock-now { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
.stock-now span { display: grid; gap: 4px; padding: 12px; border-radius: 7px; color: #71655a; background: #f4f0ec; font-size: 11px; }
.stock-now strong { color: #2d2318; font-size: 20px; font-weight: 580; }
.field-note { margin-top: 6px; color: #6f6257; font-size: 11px; }
@media (max-width: 720px) { .inventory-filter { grid-template-columns: 1fr; } .stock-now { grid-template-columns: 1fr; } .heading-actions { align-items: flex-start; flex-direction: column; gap: 3px; } }
</style>
