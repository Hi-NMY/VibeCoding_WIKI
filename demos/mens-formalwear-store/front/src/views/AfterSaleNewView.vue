<template>
  <div class="portal-page after-sale-new-page">
    <SiteHeader />
    <main class="portal-container after-sale-new-main">
      <nav class="simple-breadcrumb">
        <router-link to="/account/orders">我的订单</router-link><span>/</span>
        <router-link :to="`/orders/${order.id}`">{{
          order.orderNo
        }}</router-link><span>/</span>
        <span>售后申请</span>
      </nav>
      <header>
        <p class="portal-kicker">AFTER-SALES REQUEST / 售后申请</p>
        <h1 class="portal-title is-compact">提交售后申请</h1>
        <p class="portal-lead">一次申请只能选择一种售后类型。进行中的商品行不能重复申请。</p>
      </header>

      <form class="after-sale-form" @submit.prevent="submitApplication">
        <section class="portal-panel form-section">
          <div class="portal-section-head">
            <h2>售后类型</h2>
            <p>请选择最符合当前情况的处理方式。</p>
          </div>
          <div class="portal-choice-row type-options">
            <button
              v-for="type in types"
              :key="type.value"
              type="button"
              :class="{ active: form.type === type.value }"
              @click="form.type = type.value"
            >
              {{ type.label }}
            </button>
          </div>
        </section>

        <section class="portal-panel form-section">
          <div class="portal-section-head">
            <h2>选择商品行</h2>
            <p>仅展示当前订单中仍可申请售后的商品。</p>
          </div>
          <article v-for="item in order.items" :key="item.id" class="after-sale-item">
            <input
              v-model="form.itemIds"
              type="checkbox"
              :value="item.id"
              :aria-label="`选择${item.productName}`"
            />
            <img :src="item.image" :alt="item.productName" />
            <div>
              <p>{{ item.colorName }} / {{ item.sizeName }}</p>
              <h3>{{ item.productName }}</h3>
              <span>购买数量 {{ item.quantity }}</span>
            </div>
            <label
              ><span>售后数量</span
              ><input
                v-model.number="form.quantities[item.id]"
                type="number"
                min="1"
                :max="item.quantity"
            /></label>
          </article>
        </section>

        <section v-if="form.type === 3" class="portal-panel form-section">
          <div class="portal-section-head">
            <h2>换货规格</h2>
            <p>换货仅支持同一商品内更换颜色或尺码，且目标价格需与成交单价一致。</p>
          </div>
          <div class="portal-choice-row">
            <button
              v-for="option in exchangeOptions"
              :key="option.skuId"
              type="button"
              :class="{ active: form.targetSku === option.skuId }"
              @click="form.targetSku = option.skuId"
            >
              {{ option.label }}
            </button>
          </div>
        </section>

        <section class="portal-panel form-section">
          <div class="portal-section-head"><h2>原因与说明</h2></div>
          <div class="portal-form-grid">
            <div class="portal-field is-full">
              <span>售后原因</span>
              <div class="portal-choice-row">
                <button
                  v-for="reason in reasons"
                  :key="reason.id"
                  type="button"
                  :class="{ active: form.reasonId === reason.id }"
                  @click="form.reasonId = reason.id"
                >
                  {{ reason.name }}
                </button>
              </div>
              <small v-if="errors.reason" class="portal-field-error">{{ errors.reason }}</small>
            </div>
            <label class="portal-field is-full"
              ><span>补充说明</span
              ><textarea
                v-model.trim="form.description"
                class="portal-textarea"
                maxlength="500"
                placeholder="请描述具体问题，最多 500 字"
              ></textarea
              ><small v-if="errors.description" class="portal-field-error">{{
                errors.description
              }}</small></label
            >
            <label class="portal-field is-full"
              ><span>凭证图片（可选）</span
              ><input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                @change="selectFiles"
              /><small class="file-note">{{ fileNames }}</small></label
            >
          </div>
        </section>

        <div class="submit-bar">
          <div>
            <span>退款金额将按商品实付金额自动计算</span
            ><strong>预计 {{ formatMoney(estimatedAmount) }}</strong>
          </div>
          <button class="portal-button portal-button-primary" type="submit">提交申请</button>
        </div>
      </form>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { getCustomerDictionaries } from '@/api/catalog/dictionaries'
import { getPublicProductDetail } from '@/api/catalog/products'
import { uploadCustomerFiles } from '@/api/files'
import { applyAfterSale } from '@/api/aftersales/afterSales'
import { getOrderDetail } from '@/api/commerce/orders'
import { formatMoney } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const { showToast } = useToast()
const order = ref({ id: '', orderNo: '', createdAt: '', items: [] })
const reasons = ref([])
const exchangeOptions = ref([])
const files = ref([])
const submitting = ref(false)
const types = [
  { value: 1, label: '仅退款' },
  { value: 2, label: '退货退款' },
  { value: 3, label: '换货' },
]
const form = reactive({
  type: 1,
  itemIds: [],
  quantities: {},
  targetSku: '',
  reasonId: '',
  description: '',
})
const errors = reactive({ reasonId: '', description: '' })
const fileNames = computed(() =>
  files.value.length ? files.value.map((file) => file.name).join('、') : '未选择文件',
)
const estimatedAmount = computed(() => {
  const selected = order.value.items.filter((item) => form.itemIds.includes(item.id))
  return selected.reduce((total, item) => {
    const quantity = form.quantities[item.id] || 1
    return total + Number(item.paidAmount) * (quantity / item.quantity)
  }, 0)
})

document.title = '售后申请 · 正式男士正装'

function errorMessage(error) {
  return error?.response?.data?.message ?? error?.data?.message ?? '请求失败，请稍后重试'
}

async function loadOptions() {
  const dictionary = await getCustomerDictionaries('AFTER_SALE_REASON')
  reasons.value = dictionary.map((item) => ({ id: String(item.id), name: item.itemName }))
  form.reasonId = reasons.value[0]?.id || ''
}

async function loadExchangeOptions() {
  exchangeOptions.value = []
  form.targetSku = ''
  if (form.type !== 3 || !form.itemIds.length) return
  const orderItem = order.value.items.find((item) => item.id === form.itemIds[0])
  if (!orderItem) return
  const product = await getPublicProductDetail(orderItem.productId)
  exchangeOptions.value = product.skus
    .filter(
      (sku) =>
        String(sku.id) !== String(orderItem.skuId) &&
        Number(sku.salePrice) === Number(orderItem.unitPrice) &&
        sku.stockQuantity > 0,
    )
    .map((sku) => ({
      skuId: String(sku.id),
      label: `${sku.colorName} / ${sku.sizeName}`,
    }))
  form.targetSku = exchangeOptions.value[0]?.skuId || ''
}

function selectFiles(event) {
  files.value = [...event.target.files].slice(0, 6)
}

watch([() => form.type, () => form.itemIds], loadExchangeOptions, { deep: true })

async function submitApplication() {
  errors.reasonId = form.reasonId ? '' : '请选择售后原因'
  errors.description = form.description.length >= 5 ? '' : '请至少填写 5 个字的补充说明'
  if (!form.itemIds.length) {
    showToast('请至少选择一个商品行', 'error')
    return
  }
  if (errors.reasonId || errors.description) return
  if (form.type === 3 && !form.targetSku) {
    showToast('请选择同价换货规格', 'error')
    return
  }
  try {
    submitting.value = true
    const uploaded = files.value.length ? await uploadCustomerFiles('afterSale', files.value) : []
    const afterSaleId = await applyAfterSale({
      orderId: order.value.id,
      type: form.type,
      reasonId: form.reasonId,
      description: form.description,
      items: form.itemIds.map((orderItemId) => ({
        orderItemId,
        quantity: form.quantities[orderItemId] || 1,
        targetSkuId: form.type === 3 ? form.targetSku : null,
      })),
      imageUrls: uploaded.map((file) => file.url),
    })
    showToast('售后申请已提交，请等待审核')
    await router.push(`/after-sales/${afterSaleId}`)
  } catch (error) {
    showToast(errorMessage(error), 'error')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    order.value = await getOrderDetail(route.params.orderId)
    form.itemIds = order.value.items.map((item) => item.id)
    form.quantities = Object.fromEntries(order.value.items.map((item) => [item.id, 1]))
    await loadOptions()
    await loadExchangeOptions()
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
})
</script>

<style scoped>
.after-sale-new-main {
  padding-top: 138px;
  padding-bottom: 120px;
}

.simple-breadcrumb {
  display: flex;
  gap: 10px;
  color: var(--portal-muted);
  font-size: 12px;
}

.after-sale-new-main > header {
  margin-top: 28px;
}

.after-sale-form {
  display: grid;
  gap: 24px;
  margin-top: 42px;
}

.form-section {
  padding: 26px;
}

.type-options {
  margin-top: 22px;
}

.after-sale-item {
  display: grid;
  grid-template-columns: 24px 86px minmax(0, 1fr) 120px;
  gap: 18px;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid var(--portal-line);
}

.after-sale-item > input {
  width: 17px;
  height: 17px;
  accent-color: var(--portal-ink);
}

.after-sale-item img {
  width: 86px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
}

.after-sale-item p {
  margin: 0;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.after-sale-item h3 {
  margin: 7px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 22px;
  font-weight: 600;
}

.after-sale-item div span {
  display: block;
  margin-top: 8px;
  color: var(--portal-muted);
  font-size: 12px;
}

.after-sale-item label {
  display: grid;
  gap: 7px;
  color: var(--portal-muted);
  font-size: 12px;
}

.after-sale-item label input {
  min-height: 42px;
  padding: 0 10px;
  color: var(--portal-ink);
  border: 1px solid var(--portal-line);
}

.file-note {
  color: var(--portal-muted);
  font-size: 12px;
}

.submit-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  padding: 24px 26px;
  color: #fff;
  background: var(--portal-ink);
}

.submit-bar span {
  display: block;
  color: #bec6d2;
  font-size: 12px;
}

.submit-bar strong {
  display: block;
  margin-top: 7px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 24px;
  font-weight: 400;
}

.submit-bar .portal-button {
  color: var(--portal-ink);
  background: var(--portal-orange);
  border-color: var(--portal-orange);
}

@media (max-width: 900px) {
  .after-sale-new-main {
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .form-section {
    padding: 20px 18px;
  }

  .after-sale-item {
    grid-template-columns: 22px 70px 1fr;
  }

  .after-sale-item label {
    grid-column: 2 / 4;
  }

  .submit-bar {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
