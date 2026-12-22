<template>
  <AdminShell
    title="商品管理"
    description="查询商品并执行新增、编辑、批量上下架、调价和库存操作。"
    breadcrumb="商品与库存"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar">
          <div class="admin-query-item">
            <span>商品名称或编号</span
            ><el-input v-model="query.keyword" placeholder="请输入关键词" clearable />
          </div>
          <div class="admin-query-item">
            <span>分类</span
            ><el-select v-model="query.category" placeholder="全部"
              ><el-option label="全部" value="" /><el-option
                v-for="item in categories"
                :key="item.id"
                :label="item.itemName"
                :value="item.id"
            /></el-select>
          </div>
          <div class="admin-query-item">
            <span>状态</span
            ><el-select v-model="query.status" placeholder="全部"
                ><el-option label="全部" value="" /><el-option label="草稿" :value="1" /><el-option label="上架" :value="2" /><el-option
                label="下架"
                  :value="3"
            /></el-select>
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" @click="loadProducts">查询</el-button
            ><el-button @click="resetQuery">重置</el-button>
          </div>
        </div>
      </section>
      <section class="admin-card">
        <div class="admin-table-toolbar">
          <div>
            <el-button type="primary" @click="$router.push('/products/new')">新增商品</el-button>
            <el-button :disabled="!selectedRows.length" @click="batchStatus('上架')"
              >批量上架</el-button
            ><el-button :disabled="!selectedRows.length" @click="batchStatus('下架')"
              >批量下架</el-button
            ><el-button :disabled="!selectedRows.length" @click="openPriceDialog"
              >批量调价</el-button
            ><el-button :disabled="!selectedRows.length" @click="openStockDialog"
              >批量调库存</el-button
            >
          </div>
          <el-button @click="loadProducts">刷新</el-button>
        </div>
        <el-table
          :data="filteredRows"
          stripe
          row-key="id"
          @selection-change="selectedRows = $event"
        >
          <el-table-column type="selection" width="48" />
          <el-table-column
            prop="businessNo"
            label="商品编号"
            width="140"
            class-name="admin-code-column"
          />
          <el-table-column prop="name" label="商品名称" min-width="220" />
          <el-table-column prop="category" label="分类" width="110" />
          <el-table-column label="场景" min-width="130"
            ><template #default="{ row }">{{ row.scenes.join('、') }}</template></el-table-column
          >
          <el-table-column prop="fit" label="版型" width="110" />
          <el-table-column prop="fabric" label="面料" width="120" />
          <el-table-column label="最低售价" width="110"
            ><template #default="{ row }"
              ><span class="admin-money">¥{{ row.minPrice }}</span></template
            ></el-table-column
          >
          <el-table-column prop="stock" label="库存" width="80" />
          <el-table-column label="状态" width="90"
            ><template #default="{ row }"
              ><AdminStatusTag :status="row.statusLabel" :label="row.statusLabel" /></template
          ></el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="170" />
          <el-table-column label="操作" width="160" fixed="right"
            ><template #default="{ row }"
              ><el-button link type="primary" @click="$router.push(`/products/${row.id}/edit`)"
                >编辑</el-button
              ><el-button link type="primary" @click="$router.push('/inventory')"
                >库存</el-button
              ></template
            ></el-table-column
          >
        </el-table>
      </section>
    </div>
    <el-dialog v-model="priceDialog" title="批量调价" width="480px">
      <el-form label-position="top"
        ><el-form-item label="选择 SKU"
          ><el-table
            :data="skuOptions"
            size="small"
            max-height="300"
            @selection-change="selectedSkuRows = $event"
          >
            <el-table-column type="selection" width="42" />
            <el-table-column prop="name" label="SKU" min-width="260" />
            <el-table-column prop="price" label="当前售价" width="110" />
          </el-table></el-form-item
        ><el-form-item label="调价方式"
          ><el-radio-group v-model="priceMode"
            ><el-radio value="fixed">固定金额</el-radio
            ><el-radio value="percent">百分比</el-radio></el-radio-group
          ></el-form-item
        ><el-form-item label="调整值"
          ><el-input-number v-model="priceValue" :step="1" style="width: 100%" /></el-form-item
      ></el-form>
      <template #footer
        ><el-button @click="priceDialog = false">取消</el-button
        ><el-button type="primary" @click="applyPrice">执行调价</el-button></template
      >
    </el-dialog>
    <el-dialog v-model="stockDialog" title="批量调库存" width="480px">
      <el-form label-position="top"
        ><el-form-item label="选择 SKU"
          ><el-table
            :data="skuOptions"
            size="small"
            max-height="300"
            @selection-change="selectedSkuRows = $event"
          >
            <el-table-column type="selection" width="42" />
            <el-table-column prop="name" label="SKU" min-width="260" />
            <el-table-column prop="stock" label="当前库存" width="100" />
          </el-table></el-form-item
        ><el-form-item label="调整方式"
          ><el-radio-group v-model="stockMode"
            ><el-radio value="increase">增加</el-radio><el-radio value="decrease">减少</el-radio
            ><el-radio value="set">盘点值</el-radio></el-radio-group
          ></el-form-item
        ><el-form-item label="数量"
          ><el-input-number v-model="stockValue" :min="0" style="width: 100%" /></el-form-item
        ><el-form-item label="调整原因"
          ><el-input v-model="stockReason" type="textarea" :rows="3" /></el-form-item
      ></el-form>
      <template #footer
        ><el-button @click="stockDialog = false">取消</el-button
        ><el-button type="primary" @click="applyStock">执行调整</el-button></template
      >
    </el-dialog>
    <el-dialog v-model="resultVisible" :title="resultTitle" width="760px">
      <el-table :data="resultItems" stripe max-height="420">
        <el-table-column
          prop="businessNo"
          label="商品编号"
          width="150"
          class-name="admin-code-column"
        />
        <el-table-column prop="name" label="商品名称" min-width="210" />
        <el-table-column label="处理结果" width="110">
          <template #default="{ row }">
            <el-tag :type="row.success ? 'success' : 'danger'" size="small">
              {{ row.success ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="结果说明" min-width="230" />
      </el-table>
      <template #footer>
        <el-button type="primary" @click="resultVisible = false">知道了</el-button>
      </template>
    </el-dialog>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getDictionaries } from '@/api/catalog/dictionaries'
import {
  getAdminProductDetail,
  getAdminProducts,
  updateProductStatus,
  updateSkuPrices,
  updateSkuStocks,
} from '@/api/catalog/products'

const rows = ref([])
const categories = ref([])
const query = reactive({ keyword: '', category: '', status: '' })
const selectedRows = ref([])
const priceDialog = ref(false)
const stockDialog = ref(false)
const resultVisible = ref(false)
const resultTitle = ref('批量操作结果')
const resultItems = ref([])
const skuOptions = ref([])
const selectedSkuRows = ref([])
const priceMode = ref('fixed')
const priceValue = ref(0)
const stockMode = ref('increase')
const stockValue = ref(0)
const stockReason = ref('')
const filteredRows = computed(() => rows.value)

document.title = '商品管理 · 正式男士正装运营管理'

function resetQuery() {
  Object.assign(query, { keyword: '', category: '', status: '' })
  loadProducts()
}
async function loadProducts() {
  rows.value = (await getAdminProducts(query)).map((item) => ({
    ...item,
    category: item.categoryName,
    scenes: item.sceneNames,
    fit: item.fitName,
    fabric: item.fabricName,
    minPrice: item.minPrice,
    stock: item.totalStock,
    statusLabel: item.status === 1 ? '草稿' : item.status === 2 ? '上架' : '下架',
  }))
}

async function batchStatus(status) {
  const results = await updateProductStatus({
    productIds: selectedRows.value.map((row) => row.id),
    status: status === '上架' ? '2' : '3',
  })
  showBatchResult(`批量${status}结果`, results)
  await loadProducts()
}

async function openPriceDialog() {
  await loadSkuOptions()
  priceValue.value = 0
  selectedSkuRows.value = []
  priceDialog.value = true
}

async function openStockDialog() {
  await loadSkuOptions()
  stockValue.value = 0
  stockReason.value = ''
  selectedSkuRows.value = []
  stockDialog.value = true
}

async function loadSkuOptions() {
  const details = await Promise.all(
    selectedRows.value.map((row) => getAdminProductDetail(row.id)),
  )
  skuOptions.value = details.flatMap((detail) =>
    detail.skus.map((sku) => ({
      id: sku.id,
      skuCode: sku.skuCode,
      name: `${detail.name} / ${sku.colorName} / ${sku.sizeName}`,
      price: `¥${Number(sku.salePrice).toFixed(2)}`,
      stock: sku.stockQuantity,
    })),
  )
}

async function applyPrice() {
  if (!selectedSkuRows.value.length) {
    ElMessage.warning('请选择需要调价的 SKU')
    return
  }
  const results = await updateSkuPrices({
    skuIds: selectedSkuRows.value.map((row) => row.id),
    priceMode: priceMode.value,
    priceValue: priceValue.value,
  })
  priceDialog.value = false
  showBatchResult('批量调价结果', results)
  await loadProducts()
}

async function applyStock() {
  if (!stockReason.value) {
    ElMessage.warning('请填写库存调整原因')
    return
  }
  if (!selectedSkuRows.value.length) {
    ElMessage.warning('请选择需要调整库存的 SKU')
    return
  }
  const results = await updateSkuStocks({
    skuIds: selectedSkuRows.value.map((row) => row.id),
    stockMode: stockMode.value,
    stockValue: stockValue.value,
    reason: stockReason.value,
  })
  stockDialog.value = false
  stockReason.value = ''
  showBatchResult('批量调库存结果', results)
  await loadProducts()
}

function showBatchResult(title, items) {
  resultTitle.value = title
  resultItems.value = items
  resultVisible.value = true
  const failedCount = items.filter((item) => !item.success).length
  if (failedCount > 0) {
    ElMessage.warning(`操作完成，${failedCount} 项失败，请查看结果清单`)
  } else {
    ElMessage.success(`操作完成，${items.length} 项均处理成功`)
  }
}

onMounted(async () => {
  categories.value = await getDictionaries('CATEGORY')
  await loadProducts()
})
</script>
