<template>
  <AccountShell
    eyebrow="ADDRESS BOOK / 地址簿"
    title="收货地址"
    description="维护常用收货信息。删除默认地址后，系统会自动从剩余地址中补选一个新的默认地址。"
  >
    <div class="address-head">
      <span>{{ addressRows.length }} 个有效地址</span>
      <button class="portal-button portal-button-primary" type="button" @click="openEditor()">
        新增地址
      </button>
    </div>

    <div v-if="addressRows.length" class="address-grid">
      <article
        v-for="address in addressRows"
        :key="address.id"
        :class="{ default: address.isDefault }"
      >
        <div>
          <span v-if="address.isDefault" class="portal-badge is-info">默认地址</span>
          <h2>{{ address.receiverName }} · {{ address.mobile }}</h2>
          <p>
            {{ address.province }} {{ address.city }} {{ address.district }} {{ address.detail }}
          </p>
        </div>
        <footer>
          <button type="button" @click="setDefault(address)">设为默认</button>
          <button type="button" @click="openEditor(address)">编辑</button>
          <button type="button" class="danger" @click="askDelete(address)">删除</button>
        </footer>
      </article>
    </div>
    <div v-else class="portal-empty">
      <h3>还没有收货地址</h3>
      <p>新增地址后即可用于结算。</p>
    </div>

    <Teleport to="body">
      <Transition name="portal-fade">
        <div v-if="editorOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭地址编辑"
            @click="editorOpen = false"
          ></button>
          <form class="portal-modal" @submit.prevent="saveAddress">
            <header class="portal-dialog-head">
              <div>
                <p>ADDRESS EDITOR</p>
                <h2>{{ editingId ? '编辑地址' : '新增地址' }}</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭地址编辑"
                @click="editorOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <div class="portal-form-grid address-form">
              <label class="portal-field"
                ><span>收货人</span
                ><input v-model.trim="draft.receiverName" class="portal-input" /><small
                  v-if="errors.receiverName"
                  class="portal-field-error"
                  >{{ errors.receiverName }}</small
                ></label
              >
              <label class="portal-field"
                ><span>手机号</span><input v-model.trim="draft.mobile" class="portal-input" /><small
                  v-if="errors.mobile"
                  class="portal-field-error"
                  >{{ errors.mobile }}</small
                ></label
              >
              <label class="portal-field"
                ><span>省市区</span
                ><input
                  v-model.trim="draft.region"
                  class="portal-input"
                  placeholder="上海市 上海市 静安区"
                /><small v-if="errors.region" class="portal-field-error">{{
                  errors.region
                }}</small></label
              >
              <label class="portal-field"
                ><span>详细地址</span
                ><input v-model.trim="draft.detail" class="portal-input" /><small
                  v-if="errors.detail"
                  class="portal-field-error"
                  >{{ errors.detail }}</small
                ></label
              >
              <label class="default-check is-full"
                ><input v-model="draft.isDefault" type="checkbox" /><span>设为默认地址</span></label
              >
            </div>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="editorOpen = false">取消</button>
              <button class="portal-button portal-button-primary" type="submit">保存地址</button>
            </div>
          </form>
        </div>
      </Transition>

      <Transition name="portal-fade">
        <div v-if="deleteTarget" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="取消删除"
            @click="deleteTarget = null"
          ></button>
          <section class="portal-modal delete-dialog">
            <header class="portal-dialog-head">
              <div>
                <p>REMOVE ADDRESS</p>
                <h2>删除这个地址？</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭删除确认"
                @click="deleteTarget = null"
              >
                <X :size="20" />
              </button>
            </header>
            <p>
              删除后无法在结算页继续使用。若这是默认地址，系统会自动选择另一个地址作为默认地址。
            </p>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="deleteTarget = null">取消</button>
              <button
                class="portal-button portal-button-danger"
                type="button"
                @click="confirmDelete"
              >
                确认删除
              </button>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </AccountShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { X } from '@lucide/vue'

import AccountShell from '@/components/account/AccountShell.vue'
import { usePortalOverlayGroup } from '@/composables/usePortalOverlayGroup'
import { useToast } from '@/composables/useToast'
import {
  deleteCustomerAddress,
  getCustomerAddresses,
  saveCustomerAddress,
} from '@/api/account/addresses'

const { showToast } = useToast()
const addressRows = ref([])
const editorOpen = ref(false)
const editingId = ref('')
const deleteTarget = ref(null)
const activeOverlay = computed(() =>
  editorOpen.value ? 'address-editor' : deleteTarget.value ? 'address-delete' : '',
)
const draft = reactive({
  receiverName: '',
  mobile: '',
  region: '',
  detail: '',
  isDefault: false,
})
const errors = reactive({ receiverName: '', mobile: '', region: '', detail: '' })

function dismissActiveOverlay() {
  if (deleteTarget.value) {
    deleteTarget.value = null
  } else {
    editorOpen.value = false
  }
}

usePortalOverlayGroup(activeOverlay, dismissActiveOverlay)

document.title = '地址簿 · 正式男士正装'

function openEditor(address) {
  editingId.value = address?.id ?? ''
  Object.assign(draft, {
    receiverName: address?.receiverName ?? '',
    mobile: address?.mobile ?? '',
    region: address ? `${address.province} ${address.city} ${address.district}` : '',
    detail: address?.detail ?? '',
    isDefault: address?.isDefault ?? addressRows.length === 0,
  })
  Object.keys(errors).forEach((key) => {
    errors[key] = ''
  })
  editorOpen.value = true
}

async function loadAddresses() {
  const rows = await getCustomerAddresses()
  addressRows.value = rows.map(toViewAddress)
}

function toViewAddress(address) {
  return {
    id: address.id,
    receiverName: address.receiverName,
    mobile: address.mobile,
    province: address.provinceName,
    city: address.cityName,
    district: address.districtName,
    detail: address.detailAddress,
    postalCode: address.postalCode,
    isDefault: address.defaultAddress,
    provinceCode: address.provinceCode,
    cityCode: address.cityCode,
    districtCode: address.districtCode,
  }
}

async function saveAddress() {
  errors.receiverName = draft.receiverName ? '' : '请输入收货人'
  errors.mobile = /^1\d{10}$/.test(draft.mobile.replace(/\s/g, '')) ? '' : '请输入正确手机号'
  errors.region = draft.region ? '' : '请输入省市区'
  errors.detail = draft.detail ? '' : '请输入详细地址'
  if (Object.values(errors).some(Boolean)) {
    return
  }
  const parts = draft.region.split(/\s+/)
  const data = {
    id: editingId.value || null,
    receiverName: draft.receiverName,
    mobile: draft.mobile,
    provinceCode: `P-${parts[0] || '上海市'}`,
    provinceName: parts[0] || '上海市',
    cityCode: `C-${parts[1] || parts[0] || '上海市'}`,
    cityName: parts[1] || parts[0] || '上海市',
    districtCode: `D-${parts[2] || '未设置'}`,
    districtName: parts[2] || '未设置',
    detailAddress: draft.detail,
    postalCode: null,
    defaultAddress: draft.isDefault,
  }
  await saveCustomerAddress(data)
  await loadAddresses()
  editorOpen.value = false
  showToast('地址已保存')
}

async function setDefault(address) {
  await saveCustomerAddress({
    id: address.id,
    receiverName: address.receiverName,
    mobile: address.mobile,
    provinceCode: address.provinceCode,
    provinceName: address.province,
    cityCode: address.cityCode,
    cityName: address.city,
    districtCode: address.districtCode,
    districtName: address.district,
    detailAddress: address.detail,
    postalCode: address.postalCode,
    defaultAddress: true,
  })
  await loadAddresses()
  showToast('默认地址已更新')
}

function askDelete(address) {
  deleteTarget.value = address
}

async function confirmDelete() {
  await deleteCustomerAddress(deleteTarget.value.id)
  await loadAddresses()
  deleteTarget.value = null
  showToast('地址已删除')
}

onMounted(loadAddresses)
</script>

<style scoped>
.address-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--portal-line);
}

.address-head > span {
  color: var(--portal-muted);
  font-size: 13px;
}

.address-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-top: 24px;
}

.address-grid article {
  display: flex;
  flex-direction: column;
  min-height: 220px;
  padding: 22px;
  background: #fff;
  border: 1px solid var(--portal-line);
}

.address-grid article.default {
  border-color: var(--portal-ink);
}

.address-grid h2 {
  margin: 14px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 24px;
  font-weight: 600;
}

.address-grid p {
  margin: 12px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
  line-height: 1.75;
}

.address-grid footer {
  display: flex;
  gap: 14px;
  margin-top: auto;
  padding-top: 18px;
  border-top: 1px solid var(--portal-line);
}

.address-grid footer button {
  padding: 0;
  color: var(--portal-muted);
  background: transparent;
  border: 0;
  font-size: 12px;
}

.address-grid footer button.danger {
  color: #8f3f30;
}

.address-form {
  margin-top: 22px;
}

.default-check {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--portal-muted);
  font-size: 13px;
}

.default-check input {
  width: 17px;
  height: 17px;
  accent-color: var(--portal-ink);
}

.delete-dialog > p {
  margin: 22px 0 0;
  color: var(--portal-muted);
  font-size: 14px;
  line-height: 1.8;
}

@media (max-width: 900px) {
  .address-grid {
    grid-template-columns: 1fr;
  }
}
</style>
