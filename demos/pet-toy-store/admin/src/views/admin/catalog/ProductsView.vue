<script setup>
import { onMounted, reactive, ref } from 'vue'
import { Boxes, Pencil, Plus, RefreshCw, Search, TriangleAlert } from '@lucide/vue'
import { useRoute } from 'vue-router'
import { getCategories } from '@/api/catalog/categories'
import { getProducts } from '@/api/catalog/products'

const route = useRoute()
const initialKeyword = String(route.query.keyword || '')
const products = ref([])
const categories = ref([])
const petTypeLabels = { 1: '猫', 2: '狗', 3: '仓鼠', 4: '兔', 5: '鸟' }

const query = reactive({
  keyword: initialKeyword,
  category: 'ALL',
  status: 'ALL',
})

const applied = reactive({
  keyword: initialKeyword,
  category: 'ALL',
  status: 'ALL',
})

const refreshLoading = ref(false)

async function loadProducts() {
  try {
    const list = await getProducts({
      keyword: applied.keyword.trim() || undefined,
      shelfStatus: applied.status === 'ALL' ? undefined : applied.status === 'ON_SALE' ? 1 : 2,
      categoryId: applied.category === 'ALL' ? undefined : applied.category,
    })
    products.value = list.map((item) => {
      const prices = item.skus.map((sku) => Number(sku.price))
      const stock = item.skus.reduce((sum, sku) => sum + Number(sku.stock || 0), 0)
      return {
        id: item.id,
        no: item.productNo,
        name: item.productName,
        category: item.categoryName,
        petTypes: item.petTypes.map((value) => petTypeLabels[value]),
        shelfStatus: item.shelfStatus === 1 ? 'ON_SALE' : 'OFF_SALE',
        skuCount: item.skus.length,
        priceMin: prices.length ? Math.min(...prices).toFixed(2) : '0.00',
        priceMax: prices.length ? Math.max(...prices).toFixed(2) : '0.00',
        stock,
        lowStock: item.skus.some(
          (sku) => sku.stock > 0 && sku.stock <= sku.lowStockThreshold,
        ),
      }
    })
  } catch (error) {
    ElMessage.error(error?.message || '商品加载失败')
  }
}

async function loadCategories() {
  try {
    categories.value = await getCategories()
  } catch {
    categories.value = []
  }
}

function applyQuery() {
  applied.keyword = query.keyword
  applied.category = query.category
  applied.status = query.status
  loadProducts()
}

function resetQuery() {
  query.keyword = ''
  query.category = 'ALL'
  query.status = 'ALL'
  applyQuery()
}

async function refreshTable() {
  refreshLoading.value = true
  try {
    await loadProducts()
    ElMessage.success('商品列表已刷新')
  } finally {
    refreshLoading.value = false
  }
}

onMounted(() => Promise.all([loadProducts(), loadCategories()]))
</script>

<template>
  <div class="admin-page">
    <section class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        clearable
        placeholder="搜索商品名称"
        class="keyword-input"
        @keyup.enter="applyQuery"
      >
        <template #prefix>
          <Search :size="16" aria-hidden="true" />
        </template>
      </el-input>
      <el-select v-model="query.category" class="category-select">
        <el-option label="全部分类" value="ALL" />
        <el-option
          v-for="category in categories"
          :key="category.id"
          :label="category.categoryName"
          :value="category.id"
        />
      </el-select>
      <el-select v-model="query.status" class="status-select">
        <el-option label="全部状态" value="ALL" />
        <el-option label="在售" value="ON_SALE" />
        <el-option label="下架" value="OFF_SALE" />
      </el-select>
      <el-button type="primary" @click="applyQuery">查询</el-button>
      <el-button @click="resetQuery">重置</el-button>
      <RouterLink class="create-link" to="/admin/products/new">
        <Plus :size="16" aria-hidden="true" />
        新增商品
      </RouterLink>
    </section>

    <section class="admin-panel">
      <header class="admin-panel-head">
        <div>
          <h2>全部商品</h2>
          <span>共 {{ products.length }} 件商品</span>
        </div>
        <el-button :loading="refreshLoading" @click="refreshTable">
          <RefreshCw :size="15" aria-hidden="true" />
          刷新
        </el-button>
      </header>

      <el-table :data="products" stripe row-key="id">
        <el-table-column label="商品" min-width="260">
          <template #default="{ row }">
            <div class="product-cell">
              <span class="product-thumb"><Boxes :size="18" aria-hidden="true" /></span>
              <span>
                <strong>{{ row.name }}</strong>
                <small>{{ row.no }} · {{ row.category }}</small>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="宠物类型" min-width="150">
          <template #default="{ row }">
            <div class="pet-tags">
              <el-tag v-for="pet in row.petTypes" :key="pet" size="small" type="info">
                {{ pet }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="上下架" width="110">
          <template #default="{ row }">
            <el-tag :type="row.shelfStatus === 'ON_SALE' ? 'success' : 'info'">
              {{ row.shelfStatus === 'ON_SALE' ? '在售' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="skuCount" label="SKU 数" width="90" align="center" />
        <el-table-column label="售价区间" width="150">
          <template #default="{ row }">¥{{ row.priceMin }} - ¥{{ row.priceMax }}</template>
        </el-table-column>
        <el-table-column label="库存" width="130">
          <template #default="{ row }">
            <span :class="{ 'low-stock': row.lowStock }">
              <TriangleAlert v-if="row.lowStock" :size="14" aria-hidden="true" />
              {{ row.stock }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <RouterLink class="edit-link" :to="`/admin/products/${row.id}/edit`">
              <Pencil :size="14" aria-hidden="true" />
              编辑
            </RouterLink>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="没有匹配的商品" :image-size="72" />
        </template>
      </el-table>

      <footer class="admin-table-footer">
        <span>当前显示 {{ products.length }} 件</span>
        <el-pagination layout="prev, pager, next" :total="products.length" :page-size="10" />
      </footer>
    </section>
  </div>
</template>

<style scoped>
.keyword-input {
  width: 260px;
}

.category-select {
  width: 150px;
}

.status-select {
  width: 140px;
}

.create-link {
  align-items: center;
  background: var(--el-color-primary);
  border-radius: 8px;
  color: #263238;
  display: inline-flex;
  font-size: 13px;
  font-weight: 600;
  gap: 6px;
  margin-left: auto;
  padding: 9px 14px;
  text-decoration: none;
}

.product-cell {
  align-items: center;
  display: flex;
  gap: 11px;
}

.product-thumb {
  align-items: center;
  background: var(--el-color-primary-light-9);
  border-radius: 8px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  flex: 0 0 38px;
  height: 38px;
  justify-content: center;
}

.product-cell strong,
.product-cell small {
  display: block;
}

.product-cell strong {
  font-size: 13px;
}

.product-cell small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

.pet-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.low-stock {
  align-items: center;
  color: #8a5a00;
  display: inline-flex;
  gap: 5px;
}

.edit-link {
  align-items: center;
  color: #963b27;
  display: inline-flex;
  font-size: 12px;
  font-weight: 600;
  gap: 4px;
  text-decoration: none;
}
</style>
