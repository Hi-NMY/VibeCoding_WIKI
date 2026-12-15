<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowUpRight, Bell, BellOff, LoaderCircle, PackageSearch } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { showToast } from '@/composables/useToast'
import {
  cancelStockAlert,
  getStockAlerts,
} from '@/api/notification/stock-alerts'
import { resolveProductImage } from '@/utils/product-image'

const statusMap = {
  1: { status: 'WAITING', statusLabel: '等待补货' },
  2: { status: 'TRIGGERED', statusLabel: '已到货' },
  3: { status: 'CANCELED', statusLabel: '已取消' },
}

const alerts = ref([])
const activeFilter = ref('ALL')
const loading = ref(false)
const loadError = ref('')
const cancelingId = ref('')
const waitingCount = computed(
  () => alerts.value.filter((alert) => alert.status === 'WAITING').length,
)
const filterOptions = computed(() => [
  { value: 'ALL', label: '全部记录', count: alerts.value.length },
  {
    value: 'WAITING',
    label: '等待补货',
    count: alerts.value.filter((alert) => alert.status === 'WAITING').length,
  },
  {
    value: 'TRIGGERED',
    label: '已到货',
    count: alerts.value.filter((alert) => alert.status === 'TRIGGERED').length,
  },
  {
    value: 'CANCELED',
    label: '已取消',
    count: alerts.value.filter((alert) => alert.status === 'CANCELED').length,
  },
])

const visibleAlerts = computed(() =>
  activeFilter.value === 'ALL'
    ? alerts.value
    : alerts.value.filter((alert) => alert.status === activeFilter.value),
)

function normalizeAlert(alert) {
  const status = statusMap[alert.status] || statusMap[1]
  return {
    id: alert.id,
    product: {
      id: alert.productId,
      name: alert.productName,
      image: resolveProductImage(alert.productName, alert.imageUrl),
    },
    sku: {
      label: alert.specText || alert.skuNo,
    },
    status: status.status,
    statusLabel: status.statusLabel,
    subscribedAt: alert.subscribedAt,
    triggeredAt: alert.triggeredAt || '',
  }
}

async function loadAlerts() {
  loading.value = true
  loadError.value = ''
  try {
    const records = await getStockAlerts()
    alerts.value = (records || []).map(normalizeAlert)
  } catch {
    loadError.value = '到货提醒加载失败，请稍后重试。'
    showToast(loadError.value)
  } finally {
    loading.value = false
  }
}

async function cancelAlert(alertId) {
  if (cancelingId.value) return
  cancelingId.value = alertId
  try {
    await cancelStockAlert(alertId)
    alerts.value = alerts.value.map((alert) =>
      alert.id === alertId ? { ...alert, status: 'CANCELED', statusLabel: '已取消' } : alert,
    )
    showToast('到货提醒已取消')
  } catch {
    showToast('取消到货提醒失败，请稍后重试')
  } finally {
    cancelingId.value = ''
  }
}

onMounted(loadAlerts)
</script>

<template>
  <AccountShell
    active="stock-alerts"
    eyebrow="BACK IN STOCK"
    title="到货提醒。"
    description="订阅暂时缺货的具体款式，补货后会通过站内消息通知你一次。"
  >
    <div class="aw-toolbar">
      <div class="aw-toolbar-copy">
        <p>STOCK ALERTS</p>
        <h2>{{ waitingCount }} 个款式等待补货</h2>
        <span>同一商品款式只保留一条补货提醒，再次缺货后可以重新订阅。</span>
      </div>
      <div class="aw-toolbar-actions">
        <RouterLink class="aw-button primary" to="/products">
          <PackageSearch :size="16" aria-hidden="true" />
          查看缺货商品
        </RouterLink>
      </div>
    </div>

    <div class="alerts-panel">
      <header class="alerts-toolbar">
        <div class="aw-tabs" role="tablist" aria-label="到货提醒筛选">
          <button
            v-for="option in filterOptions"
            :key="option.value"
            class="aw-tab"
            :class="{ active: activeFilter === option.value }"
            type="button"
            @click="activeFilter = option.value"
          >
            {{ option.label }}
            <span>{{ option.count }}</span>
          </button>
        </div>
        <span>补货消息仅发送一次</span>
      </header>

      <div v-if="loading" class="aw-empty alert-empty">
        <span class="aw-empty-icon"><LoaderCircle :size="34" aria-hidden="true" /></span>
        <h3>正在同步到货提醒。</h3>
        <p>稍后就能看到每个款式的补货进度。</p>
      </div>

      <div v-else-if="loadError" class="aw-empty alert-empty">
        <span class="aw-empty-icon"><BellOff :size="34" aria-hidden="true" /></span>
        <h3>{{ loadError }}</h3>
        <button class="aw-button primary" type="button" @click="loadAlerts">重新加载</button>
      </div>

      <div v-else-if="visibleAlerts.length" class="alert-list">
        <article v-for="alert in visibleAlerts" :key="alert.id" class="alert-row">
          <img :src="alert.product.image" :alt="alert.product.name" />
          <div class="alert-main">
            <span class="alert-status" :class="alert.status.toLowerCase()">
              <Bell v-if="alert.status === 'WAITING'" :size="13" aria-hidden="true" />
              <BellOff v-else :size="13" aria-hidden="true" />
              {{ alert.statusLabel }}
            </span>
            <h3>{{ alert.product.name }}</h3>
            <p>{{ alert.sku.label }}</p>
          </div>
          <div class="alert-dates">
            <span>订阅时间</span>
            <strong>{{ alert.subscribedAt }}</strong>
            <small v-if="alert.triggeredAt">到货时间：{{ alert.triggeredAt }}</small>
            <small v-else>当前暂时缺货</small>
          </div>
          <div class="alert-actions">
            <RouterLink :to="`/products/${alert.product.id}`">
              查看商品
              <ArrowUpRight :size="14" aria-hidden="true" />
            </RouterLink>
            <button
              v-if="alert.status === 'WAITING'"
              type="button"
              :disabled="cancelingId === alert.id"
              @click="cancelAlert(alert.id)"
            >
              取消订阅
            </button>
          </div>
        </article>
      </div>

      <div v-else class="aw-empty alert-empty">
        <span class="aw-empty-icon"><Bell :size="34" aria-hidden="true" /></span>
        <h3>这个分类里还没有记录。</h3>
        <p>对缺货款式订阅提醒后，可以在这里查看状态。</p>
      </div>
    </div>
  </AccountShell>
</template>

<style scoped>
.alerts-panel {
  background: #fffdf8;
  border-radius: 16px;
  margin-top: 24px;
  overflow: hidden;
}

.alerts-toolbar {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: flex;
  gap: 20px;
  justify-content: space-between;
  padding: 16px 18px;
}

.alerts-toolbar > span {
  color: var(--muted-ink);
  font-size: 11px;
  white-space: nowrap;
}

.alert-list {
  display: flex;
  flex-direction: column;
}

.alert-row {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: 16px;
  grid-template-columns: 88px minmax(0, 1fr) minmax(175px, 0.55fr) auto;
  padding: 17px 18px;
}

.alert-row:last-child {
  border-bottom: 0;
}

.alert-row > img {
  aspect-ratio: 1;
  border-radius: 10px;
  height: 88px;
  object-fit: cover;
  width: 88px;
}

.alert-status {
  align-items: center;
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 5px;
}

.alert-status.waiting {
  color: #7a5600;
}

.alert-status.triggered {
  color: #2f6f67;
}

.alert-status.canceled {
  color: var(--muted-ink);
}

.alert-main h3 {
  font-size: 18px;
  margin: 7px 0 4px;
}

.alert-main p {
  color: var(--muted-ink);
  font-size: 11px;
  margin: 0;
}

.alert-dates span,
.alert-dates strong,
.alert-dates small {
  display: block;
}

.alert-dates span,
.alert-dates small {
  color: var(--muted-ink);
  font-size: 11px;
}

.alert-dates strong {
  font-size: 11px;
  margin: 5px 0;
}

.alert-actions {
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.alert-actions a {
  align-items: center;
  color: var(--ink);
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 4px;
  text-decoration: none;
}

.alert-actions button {
  background: transparent;
  border: 0;
  color: var(--coral-ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  padding: 5px 0;
}

.alert-actions button:disabled {
  cursor: wait;
  opacity: 0.5;
}

.alert-empty {
  border-radius: 0;
}

@media (max-width: 1080px) {
  .alert-row {
    grid-template-columns: 76px minmax(0, 1fr) auto;
  }

  .alert-row > img {
    height: 76px;
    width: 76px;
  }

  .alert-dates {
    grid-column: 2;
  }

  .alert-actions {
    grid-column: 3;
    grid-row: 1 / span 2;
  }
}

@media (max-width: 680px) {
  .alerts-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .alert-row {
    align-items: start;
    grid-template-columns: 68px 1fr;
    padding: 16px;
  }

  .alert-row > img {
    height: 68px;
    width: 68px;
  }

  .alert-dates {
    grid-column: 2;
  }

  .alert-actions {
    align-items: center;
    flex-direction: row;
    grid-column: 2;
    grid-row: auto;
  }
}
</style>
