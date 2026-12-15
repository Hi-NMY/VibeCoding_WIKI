<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Bell,
  CheckCheck,
  ChevronRight,
  CircleAlert,
  Headphones,
  Inbox,
  LoaderCircle,
  Package,
  Sparkles,
} from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { useMessageStore } from '@/store/modules/messages'
import { showToast } from '@/composables/useToast'

const messageStore = useMessageStore()
const { messages: messageList, unreadCount, loading } = storeToRefs(messageStore)
const activeFilter = ref('ALL')
const selectedId = ref('')

const typeIcons = {
  ORDER: Package,
  AFTERSALE: Headphones,
  STOCK: Bell,
  SYSTEM: Sparkles,
}

const filterOptions = computed(() => [
  { value: 'ALL', label: '全部消息', count: messageList.value.length },
  { value: 'UNREAD', label: '未读', count: unreadCount.value },
  {
    value: 'ORDER',
    label: '订单',
    count: messageList.value.filter((message) => message.type === 'ORDER').length,
  },
  {
    value: 'AFTERSALE',
    label: '售后',
    count: messageList.value.filter((message) => message.type === 'AFTERSALE').length,
  },
  {
    value: 'STOCK',
    label: '到货提醒',
    count: messageList.value.filter((message) => message.type === 'STOCK').length,
  },
  {
    value: 'SYSTEM',
    label: '系统',
    count: messageList.value.filter((message) => message.type === 'SYSTEM').length,
  },
])

const visibleMessages = computed(() => {
  if (activeFilter.value === 'ALL') return messageList.value
  if (activeFilter.value === 'UNREAD') {
    return messageList.value.filter((message) => !message.read)
  }
  return messageList.value.filter((message) => message.type === activeFilter.value)
})

const selectedMessage = computed(
  () =>
    messageList.value.find((message) => message.id === selectedId.value) ||
    visibleMessages.value[0],
)

const selectedRoute = computed(() => {
  const message = selectedMessage.value
  if (!message?.relatedId) return ''
  if (message.relatedType === 'order') return `/account/orders/${message.relatedId}`
  if (message.relatedType === 'aftersale') return `/account/aftersales/${message.relatedId}`
  if (message.relatedType === 'product') return `/products/${message.relatedId}`
  return ''
})

async function selectMessage(message) {
  selectedId.value = message.id
  if (!message.read) {
    try {
      await messageStore.markRead(message.id)
    } catch {
      showToast('消息状态更新失败，请稍后重试')
    }
  }
}

function setFilter(value) {
  activeFilter.value = value
  if (!visibleMessages.value.some((message) => message.id === selectedId.value)) {
    selectedId.value = visibleMessages.value[0]?.id || ''
  }
}

async function markAllRead() {
  try {
    await messageStore.markAllRead()
    showToast('全部消息已标记为已读', 'success')
  } catch {
    showToast('全部已读操作失败，请稍后重试')
  }
}

onMounted(async () => {
  try {
    await messageStore.loadMessages({ force: true })
    selectedId.value = messageList.value[0]?.id || ''
  } catch {
    showToast('消息加载失败，请稍后重试')
  }
})

watch(visibleMessages, (messages) => {
  if (!messages.some((message) => message.id === selectedId.value)) {
    selectedId.value = messages[0]?.id || ''
  }
})
</script>

<template>
  <AccountShell
    active="messages"
    eyebrow="MESSAGE CENTER"
    title="消息中心。"
    description="订单、售后、到货提醒和系统消息都在这里，打开后会自动标记为已读。"
  >
    <div class="aw-toolbar">
      <div class="aw-toolbar-copy">
        <p>INBOX</p>
        <h2>{{ unreadCount }} 条未读消息</h2>
        <span>消息会保留在你的账户中，方便随时回看。</span>
      </div>
      <div class="aw-toolbar-actions">
        <button
          class="aw-button primary"
          type="button"
          :disabled="!unreadCount"
          @click="markAllRead"
        >
          <CheckCheck :size="16" aria-hidden="true" />
          全部已读
        </button>
      </div>
    </div>

    <div class="aw-tabs message-tabs" role="tablist" aria-label="消息筛选">
      <button
        v-for="option in filterOptions"
        :key="option.value"
        class="aw-tab"
        :class="{ active: activeFilter === option.value }"
        type="button"
        @click="setFilter(option.value)"
      >
        {{ option.label }}
        <span>{{ option.count }}</span>
      </button>
    </div>

    <div v-if="loading && !messageList.length" class="aw-empty">
      <span class="aw-empty-icon"><LoaderCircle :size="34" aria-hidden="true" /></span>
      <h3>正在读取消息。</h3>
      <p>订单、售后和到货状态正在同步。</p>
    </div>

    <div v-else-if="visibleMessages.length" class="message-layout">
      <section class="message-list" aria-label="消息列表">
        <button
          v-for="message in visibleMessages"
          :key="message.id"
          type="button"
          class="message-row"
          :class="{ active: message.id === selectedMessage?.id, unread: !message.read }"
          @click="selectMessage(message)"
        >
          <span class="message-icon" :class="message.type.toLowerCase()">
            <component :is="typeIcons[message.type]" :size="17" aria-hidden="true" />
          </span>
          <span class="message-copy">
            <span>
              <strong>{{ message.title }}</strong>
              <i v-if="!message.read"></i>
            </span>
            <small>{{ message.typeLabel }} · {{ message.time }}</small>
            <p>{{ message.content }}</p>
          </span>
          <ChevronRight :size="16" aria-hidden="true" />
        </button>
      </section>

      <aside v-if="selectedMessage" class="message-detail">
        <span class="detail-icon" :class="selectedMessage.type.toLowerCase()">
          <component :is="typeIcons[selectedMessage.type]" :size="25" aria-hidden="true" />
        </span>
        <p>{{ selectedMessage.typeLabel }} MESSAGE</p>
        <h2>{{ selectedMessage.title }}</h2>
        <time>{{ selectedMessage.time }}</time>
        <div class="detail-body">
          <p>{{ selectedMessage.content }}</p>
          <p v-if="selectedMessage.type === 'AFTERSALE'">
            售后处理进度会同步更新，你可以在关联详情中查看审核、退款和积分影响。
          </p>
          <p v-if="selectedMessage.type === 'STOCK'">
            到货提醒只发送一次；如果之后再次缺货，需要在商品详情重新订阅。
          </p>
          <p v-if="selectedMessage.type === 'SYSTEM'">
            这条消息用于说明当前会员、积分或服务规则，规则更新后会继续通过站内消息通知。
          </p>
        </div>
        <RouterLink v-if="selectedRoute" class="aw-button primary" :to="selectedRoute">
          查看关联内容
          <ChevronRight :size="15" aria-hidden="true" />
        </RouterLink>
        <span class="retention-note">
          <CircleAlert :size="14" aria-hidden="true" />
          消息不可删除，仅可标记为已读。
        </span>
      </aside>
    </div>

    <div v-else class="aw-empty">
      <span class="aw-empty-icon"><Inbox :size="34" aria-hidden="true" /></span>
      <h3>这个分类里没有消息。</h3>
      <p>切换消息分类，或者等待订单、售后和到货状态更新。</p>
    </div>
  </AccountShell>
</template>

<style scoped>
.message-tabs {
  margin-top: 24px;
}

.message-layout {
  align-items: start;
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1.1fr) minmax(330px, 0.9fr);
  margin-top: 14px;
}

.message-list {
  background: #fffdf8;
  border-radius: 16px;
  overflow: hidden;
}

.message-row {
  align-items: center;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--line);
  color: var(--ink);
  cursor: pointer;
  display: grid;
  font: inherit;
  gap: 12px;
  grid-template-columns: 42px 1fr auto;
  padding: 16px 17px;
  text-align: left;
  width: 100%;
}

.message-row:last-child {
  border-bottom: 0;
}

.message-row.active {
  background: var(--canvas);
}

.message-icon,
.detail-icon {
  align-items: center;
  border-radius: 50%;
  display: flex;
  justify-content: center;
}

.message-icon {
  height: 40px;
  width: 40px;
}

.message-icon.order,
.detail-icon.order {
  background: #dce8ef;
  color: #35566d;
}

.message-icon.aftersale,
.detail-icon.aftersale {
  background: #f8ded6;
  color: var(--coral-ink);
}

.message-icon.stock,
.detail-icon.stock {
  background: #d9efeb;
  color: #2f6f67;
}

.message-icon.system,
.detail-icon.system {
  background: #f8e7b3;
  color: #74570e;
}

.message-copy {
  min-width: 0;
}

.message-copy > span {
  align-items: center;
  display: flex;
  gap: 7px;
}

.message-copy strong {
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.message-copy i {
  background: var(--coral);
  border-radius: 50%;
  flex-shrink: 0;
  height: 7px;
  width: 7px;
}

.message-copy small {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  margin-top: 4px;
}

.message-copy p {
  color: var(--muted-ink);
  font-size: 11px;
  line-height: 1.55;
  margin: 6px 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.message-row > svg {
  color: #a1aaaf;
}

.message-detail {
  background: var(--ink);
  border-radius: 16px;
  color: #fff;
  min-height: 440px;
  padding: 26px;
  position: sticky;
  top: 108px;
}

.detail-icon {
  height: 54px;
  width: 54px;
}

.message-detail > p:first-of-type {
  color: var(--sun);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 20px 0 7px;
}

.message-detail h2 {
  font-size: clamp(26px, 2vw, 36px);
  letter-spacing: -1.3px;
  line-height: 1.3;
  margin: 0;
}

.message-detail time {
  color: rgba(255, 255, 255, 0.68);
  display: block;
  font-size: 11px;
  margin-top: 9px;
}

.detail-body {
  border-bottom: 1px solid rgba(255, 255, 255, 0.13);
  border-top: 1px solid rgba(255, 255, 255, 0.13);
  margin-top: 22px;
  padding: 18px 0;
}

.detail-body p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  line-height: 1.75;
  margin: 0 0 10px;
}

.detail-body p:last-child {
  margin-bottom: 0;
}

.message-detail .aw-button {
  margin-top: 18px;
}

.retention-note {
  align-items: center;
  color: rgba(255, 255, 255, 0.68);
  display: flex;
  font-size: 11px;
  gap: 5px;
  margin-top: 15px;
}

@media (max-width: 1120px) {
  .message-layout {
    grid-template-columns: 1fr;
  }

  .message-detail {
    min-height: 0;
    position: static;
  }
}

@media (max-width: 680px) {
  .message-tabs {
    flex-wrap: nowrap;
    max-width: calc(100vw - 64px);
    overflow-x: auto;
    padding-bottom: 5px;
  }

  .message-tabs .aw-tab {
    flex-shrink: 0;
  }

  .message-row {
    align-items: start;
    grid-template-columns: 38px 1fr;
  }

  .message-row > svg {
    display: none;
  }

  .message-copy p {
    white-space: normal;
  }
}
</style>
