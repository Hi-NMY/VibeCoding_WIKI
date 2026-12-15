<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Check, MapPin, Pencil, Plus, Trash2, X } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { showToast } from '@/composables/useToast'
import { useAccountStore } from '@/store/modules/account'

const accountStore = useAccountStore()
const drawerOpen = ref(false)
const deleteOpen = ref(false)
const editingId = ref('')
const deletingId = ref('')
const saving = ref(false)
const deleting = ref(false)
const errors = reactive({})
const form = reactive(createEmptyForm())

const addressList = computed(() => accountStore.addresses)
const defaultCount = computed(
  () => addressList.value.filter((address) => address.isDefault).length,
)
const deleteTarget = computed(() =>
  addressList.value.find((address) => address.id === deletingId.value),
)

function createEmptyForm() {
  return {
    recipientName: '',
    phone: '',
    province: '',
    city: '',
    district: '',
    detailAddress: '',
  }
}

function openCreate() {
  editingId.value = ''
  Object.assign(form, createEmptyForm())
  clearErrors()
  drawerOpen.value = true
}

function openEdit(address) {
  editingId.value = address.id
  Object.assign(form, {
    recipientName: address.recipientName,
    phone: address.phone,
    province: address.province,
    city: address.city,
    district: address.district,
    detailAddress: address.detailAddress,
  })
  clearErrors()
  drawerOpen.value = true
}

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
}

function validate() {
  clearErrors()
  if (!form.recipientName.trim()) errors.recipientName = '请输入收货人'
  if (!/^1[\d\s]{10,13}$/.test(form.phone.trim())) errors.phone = '请输入正确的手机号'
  if (!form.province.trim()) errors.province = '请输入省份'
  if (!form.city.trim()) errors.city = '请输入城市'
  if (!form.district.trim()) errors.district = '请输入区县'
  if (!form.detailAddress.trim()) errors.detailAddress = '请输入详细地址'
  return Object.keys(errors).length === 0
}

async function saveAddress() {
  if (!validate()) return
  saving.value = true
  const payload = {
    recipientName: form.recipientName.trim(),
    phone: form.phone.trim(),
    province: form.province.trim(),
    city: form.city.trim(),
    district: form.district.trim(),
    detailAddress: form.detailAddress.trim(),
    isDefault: false,
  }
  try {
    if (editingId.value) {
      const current = addressList.value.find((address) => address.id === editingId.value)
      await accountStore.editAddress(editingId.value, {
        ...payload,
        isDefault: Boolean(current?.isDefault),
      })
      showToast('收货地址已更新', 'success')
    } else {
      await accountStore.addAddress(payload)
      showToast('收货地址已添加', 'success')
    }
    drawerOpen.value = false
  } catch (error) {
    errors.form = error?.message || '收货地址保存失败'
  } finally {
    saving.value = false
  }
}

function requestDelete(address) {
  deletingId.value = address.id
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target) return
  deleting.value = true
  try {
    await accountStore.removeAddress(target.id)
    deleteOpen.value = false
    deletingId.value = ''
    showToast('地址已删除', 'success')
  } catch (error) {
    showToast(error?.message || '地址删除失败')
  } finally {
    deleting.value = false
  }
}

async function setDefault(addressId) {
  try {
    await accountStore.makeDefaultAddress(addressId)
    showToast('默认地址已更新', 'success')
  } catch (error) {
    showToast(error?.message || '默认地址更新失败')
  }
}

function regionText(address) {
  return `${address.province} ${address.city} ${address.district}`
}

onMounted(async () => {
  try {
    await accountStore.loadAddresses()
  } catch (error) {
    errors.form = error?.message || '收货地址加载失败'
  }
})
</script>

<template>
  <AccountShell
    active="addresses"
    eyebrow="DELIVERY ADDRESSES"
    title="收货地址。"
    description="管理常用收货信息，结算时会优先使用默认地址。"
  >
    <div class="aw-toolbar">
      <div class="aw-toolbar-copy">
        <p>ADDRESS BOOK</p>
        <h2>{{ addressList.length }} 个常用地址</h2>
        <span>当前有 {{ defaultCount }} 个默认地址，删除后会从剩余地址中自动补位。</span>
      </div>
      <div class="aw-toolbar-actions">
        <button class="aw-button primary" type="button" @click="openCreate">
          <Plus :size="16" aria-hidden="true" />
          新增地址
        </button>
      </div>
    </div>

    <div v-if="addressList.length" class="address-grid">
      <article
        v-for="address in addressList"
        :key="address.id"
        class="address-card"
        :class="{ default: address.isDefault }"
      >
        <header>
          <span class="address-tag">
            <MapPin :size="15" aria-hidden="true" />
            收货地址
          </span>
          <strong v-if="address.isDefault">
            <Check :size="13" aria-hidden="true" />
            默认地址
          </strong>
        </header>
        <div class="address-person">
          <h3>{{ address.recipientName }}</h3>
          <span>{{ address.phone }}</span>
        </div>
        <p>{{ regionText(address) }}<br />{{ address.detailAddress }}</p>
        <footer>
          <button v-if="!address.isDefault" type="button" @click="setDefault(address.id)">
            设为默认
          </button>
          <span v-else>结算时优先使用</span>
          <div>
            <button type="button" aria-label="编辑地址" @click="openEdit(address)">
              <Pencil :size="15" />
            </button>
            <button type="button" aria-label="删除地址" @click="requestDelete(address)">
              <Trash2 :size="15" />
            </button>
          </div>
        </footer>
      </article>
    </div>

    <div v-else class="aw-empty">
      <span class="aw-empty-icon"><MapPin :size="34" aria-hidden="true" /></span>
      <h3>还没有收货地址。</h3>
      <p>新增一个常用地址，结算时就不用重复填写。</p>
      <button class="aw-button primary" type="button" @click="openCreate">新增第一个地址</button>
    </div>
  </AccountShell>

  <Transition name="aw-drawer">
    <div v-if="drawerOpen" class="aw-drawer-layer">
      <button
        class="aw-backdrop"
        type="button"
        aria-label="关闭地址表单"
        @click="drawerOpen = false"
      ></button>
      <aside class="aw-drawer-panel" aria-label="地址表单">
        <header class="aw-drawer-header">
          <div>
            <p>DELIVERY ADDRESS</p>
            <h2>{{ editingId ? '编辑地址' : '新增地址' }}</h2>
          </div>
          <button
            class="aw-icon-button"
            type="button"
            aria-label="关闭"
            @click="drawerOpen = false"
          >
            <X :size="19" />
          </button>
        </header>

        <form id="address-form" class="aw-drawer-body" novalidate @submit.prevent="saveAddress">
          <div class="aw-form-grid two">
            <label class="aw-field" :class="{ 'has-error': errors.recipientName }">
              <span>收货人</span>
              <input
                v-model="form.recipientName"
                type="text"
                placeholder="请输入姓名"
                autocomplete="name"
              />
              <small v-if="errors.recipientName">{{ errors.recipientName }}</small>
            </label>
            <label class="aw-field" :class="{ 'has-error': errors.phone }">
              <span>手机号</span>
              <input
                v-model="form.phone"
                type="tel"
                inputmode="tel"
                placeholder="请输入手机号"
                autocomplete="tel"
              />
              <small v-if="errors.phone">{{ errors.phone }}</small>
            </label>
          </div>

          <div class="region-grid">
            <label class="aw-field" :class="{ 'has-error': errors.province }">
              <span>省</span>
              <input v-model="form.province" type="text" placeholder="上海市" />
              <small v-if="errors.province">{{ errors.province }}</small>
            </label>
            <label class="aw-field" :class="{ 'has-error': errors.city }">
              <span>市</span>
              <input v-model="form.city" type="text" placeholder="上海市" />
              <small v-if="errors.city">{{ errors.city }}</small>
            </label>
            <label class="aw-field" :class="{ 'has-error': errors.district }">
              <span>区县</span>
              <input v-model="form.district" type="text" placeholder="徐汇区" />
              <small v-if="errors.district">{{ errors.district }}</small>
            </label>
          </div>

          <label class="aw-field" :class="{ 'has-error': errors.detailAddress }">
            <span>详细地址</span>
            <textarea
              v-model="form.detailAddress"
              rows="3"
              placeholder="街道、门牌号、楼栋和房间号"
            ></textarea>
            <small v-if="errors.detailAddress">{{ errors.detailAddress }}</small>
          </label>

          <p v-if="errors.form" class="form-error">{{ errors.form }}</p>
        </form>

        <footer class="aw-drawer-footer">
          <button class="aw-button soft" type="button" @click="drawerOpen = false">取消</button>
          <button class="aw-button primary" type="button" :disabled="saving" @click="saveAddress">
            {{ saving ? '保存中…' : '保存地址' }}
          </button>
        </footer>
      </aside>
    </div>
  </Transition>

  <Transition name="aw-modal">
    <div v-if="deleteOpen" class="aw-modal-layer">
      <button
        class="aw-backdrop"
        type="button"
        aria-label="关闭删除确认"
        @click="deleteOpen = false"
      ></button>
      <section
        class="aw-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-address-title"
      >
        <span class="aw-modal-icon danger"><Trash2 :size="21" aria-hidden="true" /></span>
        <h2 id="delete-address-title">删除这个收货地址？</h2>
        <p>
          将删除「{{ deleteTarget?.recipientName }} · {{ deleteTarget ? regionText(deleteTarget) : '' }}」。
          <template v-if="deleteTarget?.isDefault">删除后会自动补选一个默认地址。</template>
        </p>
        <div class="aw-modal-actions">
          <button class="aw-button soft" type="button" @click="deleteOpen = false">保留地址</button>
          <button class="aw-button danger" type="button" :disabled="deleting" @click="confirmDelete">
            {{ deleting ? '删除中…' : '确认删除' }}
          </button>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.address-grid {
  display: grid;
  gap: 15px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 30px;
}

.address-card {
  background: #fffdf8;
  border: 1px solid transparent;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  min-height: 255px;
  padding: 22px;
}

.address-card.default {
  border-color: var(--mint);
}

.address-card > header {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.address-tag {
  align-items: center;
  background: var(--canvas);
  border-radius: 999px;
  color: var(--ink);
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 6px;
  padding: 7px 10px;
}

.address-card > header strong {
  align-items: center;
  color: #2f6f67;
  display: inline-flex;
  font-size: 11px;
  gap: 4px;
}

.address-person {
  align-items: baseline;
  display: flex;
  gap: 11px;
  margin-top: 22px;
}

.address-person h3 {
  font-size: 22px;
  margin: 0;
}

.address-person span {
  color: var(--muted-ink);
  font-size: 13px;
}

.address-card > p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.75;
  margin: 12px 0 25px;
}

.address-card > footer {
  align-items: center;
  border-top: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 14px;
}

.address-card > footer > button {
  background: transparent;
  border: 0;
  color: var(--coral-ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  font-weight: 900;
  padding: 5px 0;
}

.address-card > footer > span {
  color: var(--muted-ink);
  font-size: 11px;
}

.address-card > footer div {
  display: flex;
  gap: 7px;
}

.address-card > footer div button {
  align-items: center;
  background: var(--canvas);
  border: 0;
  border-radius: 50%;
  color: var(--muted-ink);
  cursor: pointer;
  display: flex;
  height: 34px;
  justify-content: center;
  width: 34px;
}

.region-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-bottom: 15px;
  margin-top: 15px;
}

.aw-drawer-body {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.as-block {
  margin-top: 1px;
}

.form-error {
  color: #a83725;
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
}

.aw-button:disabled {
  cursor: wait;
  opacity: 0.66;
}

@media (max-width: 1080px) {
  .address-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .address-card {
    min-height: 235px;
    padding: 18px;
  }

  .region-grid {
    grid-template-columns: 1fr;
  }
}
</style>
