<template>
  <AdminShell
    title="库存管理"
    description="按商品、SKU、库存状态和低库存条件查询库存，并查看库存流水。"
    breadcrumb="商品与库存"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar">
          <div class="admin-query-item">
            <span>商品或 SKU</span
            ><el-input v-model="query.keyword" placeholder="请输入关键词" clearable />
          </div>
          <div class="admin-query-item">
            <span>库存状态</span
            ><el-select v-model="query.status" placeholder="全部"
                ><el-option label="全部" value="" /><el-option label="正常" value="normal" /><el-option
                label="低库存"
                  value="low" /><el-option label="售罄" value="soldOut"
            /></el-select>
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" @click="loadInventory">查询</el-button
            ><el-button @click="resetQuery">重置</el-button>
          </div>
        </div>
      </section>
      <section class="admin-card">
        <div class="admin-table-toolbar">
          <span class="admin-muted">共 {{ filteredRows.length }} 个 SKU</span
          ><el-button @click="loadInventory">刷新</el-button>
        </div>
        <el-table :data="filteredRows" stripe>
          <el-table-column
            prop="skuCode"
            label="SKU 编码"
            min-width="190"
            class-name="admin-code-column"
          />
          <el-table-column prop="productName" label="商品" min-width="210" />
          <el-table-column prop="color" label="颜色" width="100" />
          <el-table-column prop="size" label="尺码" width="80" />
          <el-table-column prop="stock" label="当前库存" width="100" />
          <el-table-column prop="threshold" label="低库存阈值" width="110" />
          <el-table-column label="状态" width="100"
            ><template #default="{ row }"
              ><AdminStatusTag :status="row.status" :label="row.status" /></template
          ></el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="170" />
          <el-table-column label="操作" width="190" fixed="right"
            ><template #default="{ row }"
              ><el-button link type="primary" @click="openAdjust(row)">调整库存</el-button
              ><el-button link type="primary" @click="openLogs(row)">查看流水</el-button></template
            ></el-table-column
          >
        </el-table>
      </section>
    </div>
    <el-drawer v-model="adjustVisible" title="调整库存" size="440px">
      <el-form label-position="top"
        ><el-form-item label="SKU"
          ><el-input :model-value="activeRow?.skuCode" disabled /></el-form-item
        ><el-form-item label="调整方式"
          ><el-radio-group v-model="adjust.mode"
            ><el-radio value="increase">增加</el-radio><el-radio value="decrease">减少</el-radio
            ><el-radio value="set">盘点值</el-radio></el-radio-group
          ></el-form-item
        ><el-form-item label="调整数量"
          ><el-input-number v-model="adjust.quantity" :min="0" style="width: 100%" /></el-form-item
        ><el-form-item label="调整原因"
          ><el-input v-model="adjust.reason" type="textarea" :rows="3" /></el-form-item
      ></el-form>
      <template #footer
        ><el-button @click="adjustVisible = false">取消</el-button
        ><el-button type="primary" @click="saveAdjust">确认调整</el-button></template
      >
    </el-drawer>
    <el-drawer v-model="logsVisible" title="库存流水" size="620px">
      <el-table :data="stockLogs" size="small"
        ><el-table-column prop="type" label="类型" width="100" /><el-table-column
          prop="change"
          label="变更"
          width="80" /><el-table-column prop="before" label="变更前" width="90" /><el-table-column
          prop="after"
          label="变更后"
          width="90" /><el-table-column
          prop="operator"
          label="操作人"
          width="110" /><el-table-column prop="time" label="时间" min-width="170" /><el-table-column
          prop="reason"
          label="原因"
          min-width="140"
      /></el-table>
    </el-drawer>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import {
  adjustInventory,
  getInventory,
  getInventoryLogs,
} from '@/api/catalog/inventory'

const rows = ref([])
const query = reactive({ keyword: '', status: '' })
const adjustVisible = ref(false)
const logsVisible = ref(false)
const activeRow = ref(null)
const adjust = reactive({ mode: 'increase', quantity: 0, reason: '' })
const stockLogs = ref([])
const filteredRows = computed(() => rows.value)

document.title = '库存管理 · 正式男士正装运营管理'

function resetQuery() {
  query.keyword = ''
  query.status = ''
  loadInventory()
}

async function loadInventory() {
  rows.value = await getInventory(query)
}

function openAdjust(row) {
  activeRow.value = row
  Object.assign(adjust, { mode: 'increase', quantity: 0, reason: '' })
  adjustVisible.value = true
}
async function saveAdjust() {
  if (!adjust.reason) {
    ElMessage.warning('请填写库存调整原因')
    return
  }
  await adjustInventory({
    skuId: activeRow.value.id,
    mode: adjust.mode,
    quantity: adjust.quantity,
    reason: adjust.reason,
  })
  adjustVisible.value = false
  await loadInventory()
  ElMessage.success('库存已调整并生成流水')
}
async function openLogs(row) {
  activeRow.value = row
  const typeLabels = {
    1: '支付扣减',
    2: '手工增加',
    3: '手工减少',
    4: '盘点调整',
    5: '退货回库',
  }
  stockLogs.value = (await getInventoryLogs(row.id)).map((log) => ({
    type: typeLabels[log.changeType] || '库存调整',
    change: log.changeQuantity,
    before: log.beforeQuantity,
    after: log.afterQuantity,
    operator: log.operatorType === 2 ? '管理员' : log.operatorType === 1 ? '顾客' : '系统',
    time: log.createdAt,
    reason: log.changeReason || '',
  }))
  logsVisible.value = true
}

onMounted(loadInventory)
</script>
