<script setup>
import { onMounted, reactive, ref } from 'vue'
import { Check, MapPin, Pencil, Plus, Trash2, X } from '@lucide/vue'
import {
  createConsumerAddress,
  deleteConsumerAddress,
  listConsumerAddresses,
  setConsumerDefaultAddress,
  updateConsumerAddress,
} from '@/api/account/addresses'
import AccountShell from '@/components/account/AccountShell.vue'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/store/modules/commerce'

const commerce = useCommerceStore()
const { showToast } = useToast()

const editDialogOpen = ref(false)
const deleteDialogOpen = ref(false)
const addressToDelete = ref(null)
const form = reactive({
  id: '',
  receiverName: '',
  mobile: '',
  province: '上海市',
  city: '上海市',
  district: '',
  detail: '',
  tag: '家',
  isDefault: false,
})
const errors = reactive({})
const loading = ref(false)
const saving = ref(false)
const pageError = ref('')

function normalizeAddress(address) {
  return {
    id: address.addressId,
    receiverName: address.receiverName,
    mobile: address.receiverMobile,
    province: address.province,
    city: address.city,
    district: address.district,
    detail: address.detailAddress,
    tag: address.addressTag || '地址',
    isDefault: address.defaultAddress,
  }
}

async function loadAddresses() {
  loading.value = true
  pageError.value = ''
  try {
    const result = await listConsumerAddresses()
    commerce.replaceAddresses(result.map(normalizeAddress))
  } catch (error) {
    pageError.value = error?.message || '收货地址加载失败'
  } finally {
    loading.value = false
  }
}

function resetForm(address = null) {
  Object.assign(form, {
    id: address?.id ?? '',
    receiverName: address?.receiverName ?? '',
    mobile: address?.mobile ?? '',
    province: address?.province ?? '上海市',
    city: address?.city ?? '上海市',
    district: address?.district ?? '',
    detail: address?.detail ?? '',
    tag: address?.tag ?? '家',
    isDefault: address?.isDefault ?? commerce.addresses.length === 0,
  })
  Object.keys(errors).forEach((key) => delete errors[key])
}

function openCreate() {
  if (commerce.addresses.length >= 20) {
    showToast('地址数量已达到 20 条上限')
    return
  }
  resetForm()
  editDialogOpen.value = true
}

function openEdit(address) {
  resetForm(address)
  editDialogOpen.value = true
}

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key])
  if (!form.receiverName.trim()) errors.receiverName = '请输入收货人姓名'
  if (!/^1[3-9]\d{9}$/.test(form.mobile)) errors.mobile = '请输入正确手机号'
  if (!form.district.trim()) errors.district = '请输入所在区县'
  if (!form.detail.trim()) errors.detail = '请输入详细地址'
  return Object.keys(errors).length === 0
}

async function save() {
  if (!validate()) return
  saving.value = true
  pageError.value = ''
  const payload = {
    addressId: form.id || null,
    receiverName: form.receiverName.trim(),
    receiverMobile: form.mobile.trim(),
    province: form.province.trim(),
    city: form.city.trim(),
    district: form.district.trim(),
    detailAddress: form.detail.trim(),
    addressTag: form.tag.trim() || null,
    defaultAddress: form.isDefault,
  }
  try {
    if (form.id) {
      await updateConsumerAddress(payload)
    } else {
      await createConsumerAddress(payload)
    }
    editDialogOpen.value = false
    await loadAddresses()
    showToast(form.id ? '地址已更新' : '收货地址已新增')
  } catch (error) {
    pageError.value = error?.message || '地址保存失败'
  } finally {
    saving.value = false
  }
}

function askDelete(address) {
  addressToDelete.value = address
  deleteDialogOpen.value = true
}

async function confirmDelete() {
  if (!addressToDelete.value) return
  saving.value = true
  try {
    await deleteConsumerAddress(addressToDelete.value.id)
    deleteDialogOpen.value = false
    addressToDelete.value = null
    await loadAddresses()
    showToast('地址已删除')
  } catch (error) {
    pageError.value = error?.message || '地址删除失败'
  } finally {
    saving.value = false
  }
}

async function setDefault(address) {
  saving.value = true
  try {
    await setConsumerDefaultAddress(address.id)
    await loadAddresses()
  } catch (error) {
    pageError.value = error?.message || '默认地址设置失败'
  } finally {
    saving.value = false
  }
}

onMounted(loadAddresses)
</script>

<template>
  <AccountShell
    active="addresses"
    title="地址管理"
    description="管理收货人、手机号和详细地址，最多可保存 20 条，默认地址只有一个。"
  >
    <p v-if="pageError" class="field-error page-alert" role="alert">{{ pageError }}</p>
    <div class="addresses-toolbar">
      <p>{{ loading ? '正在加载地址…' : `已保存 ${commerce.addresses.length} / 20 条地址` }}</p>
      <button class="storefront-button" type="button" :disabled="commerce.addresses.length >= 20" @click="openCreate">
        <Plus :size="16" :stroke-width="1.5" />
        新增地址
      </button>
    </div>

    <div v-if="commerce.addresses.length" class="address-list">
      <article v-for="address in commerce.addresses" :key="address.id" class="address-card">
        <div class="address-card-heading">
          <span>{{ address.tag }}</span>
          <em v-if="address.isDefault">默认地址</em>
        </div>
        <h2>{{ address.receiverName }}</h2>
        <p>{{ address.province }} {{ address.city }} {{ address.district }} {{ address.detail }}</p>
        <small>{{ address.mobile }}</small>
        <div class="address-card-actions">
          <button
            v-if="!address.isDefault"
            class="text-button"
            type="button"
            :disabled="saving"
            @click="setDefault(address)"
          >
            <Check :size="14" :stroke-width="1.5" />
            设为默认
          </button>
          <button class="text-button" type="button" @click="openEdit(address)">
            <Pencil :size="14" :stroke-width="1.5" />
            编辑
          </button>
          <button class="text-button text-button--danger" type="button" @click="askDelete(address)">
            <Trash2 :size="14" :stroke-width="1.5" />
            删除
          </button>
        </div>
      </article>
    </div>

    <div v-else class="empty-state">
      <MapPin :size="36" :stroke-width="1.3" />
      <h2>还没有收货地址</h2>
      <p>新增第一条地址后会自动设为默认地址。</p>
      <button class="storefront-button" type="button" @click="openCreate">新增地址</button>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="editDialogOpen" class="modal-backdrop" @click.self="editDialogOpen = false"></div>
      </Transition>
      <Transition name="dialog">
        <section v-if="editDialogOpen" class="dialog dialog--wide" role="dialog" aria-modal="true" aria-labelledby="address-edit-title">
          <header class="dialog-header">
            <div>
              <h2 id="address-edit-title">{{ form.id ? '编辑地址' : '新增地址' }}</h2>
              <p>请填写完整收货信息。第一条地址会自动设为默认。</p>
            </div>
            <button class="icon-button" type="button" aria-label="关闭" @click="editDialogOpen = false">
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>

          <form class="form-stack" novalidate @submit.prevent="save">
            <div class="field-grid">
              <div class="form-field" :class="{ 'has-error': errors.receiverName }">
                <label for="address-receiver">收货人</label>
                <input id="address-receiver" v-model="form.receiverName" type="text" maxlength="30" />
                <span v-if="errors.receiverName" class="field-error">{{ errors.receiverName }}</span>
              </div>
              <div class="form-field" :class="{ 'has-error': errors.mobile }">
                <label for="address-mobile">手机号</label>
                <input id="address-mobile" v-model="form.mobile" type="tel" inputmode="numeric" maxlength="11" />
                <span v-if="errors.mobile" class="field-error">{{ errors.mobile }}</span>
              </div>
            </div>
            <div class="field-grid field-grid--three">
              <div class="form-field">
                <label for="address-province">省</label>
                <input id="address-province" v-model="form.province" type="text" />
              </div>
              <div class="form-field">
                <label for="address-city">市</label>
                <input id="address-city" v-model="form.city" type="text" />
              </div>
              <div class="form-field" :class="{ 'has-error': errors.district }">
                <label for="address-district">区县</label>
                <input id="address-district" v-model="form.district" type="text" />
                <span v-if="errors.district" class="field-error">{{ errors.district }}</span>
              </div>
            </div>
            <div class="form-field" :class="{ 'has-error': errors.detail }">
              <label for="address-detail">详细地址</label>
              <input id="address-detail" v-model="form.detail" type="text" maxlength="120" />
              <span v-if="errors.detail" class="field-error">{{ errors.detail }}</span>
            </div>
            <div class="field-grid">
              <div class="form-field">
                <label for="address-tag">地址标签</label>
                <input id="address-tag" v-model="form.tag" type="text" maxlength="10" />
              </div>
              <label class="inline-check default-check">
                <input v-model="form.isDefault" type="checkbox" />
                设为默认地址
              </label>
            </div>
            <div class="dialog-actions">
              <button class="storefront-button storefront-button--ghost" type="button" @click="editDialogOpen = false">取消</button>
              <button class="storefront-button" type="submit" :disabled="saving">
                {{ saving ? '正在保存…' : '保存地址' }}
              </button>
            </div>
          </form>
        </section>
      </Transition>

      <Transition name="fade">
        <div v-if="deleteDialogOpen" class="modal-backdrop" @click.self="deleteDialogOpen = false"></div>
      </Transition>
      <Transition name="dialog">
        <section v-if="deleteDialogOpen" class="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-address-title">
          <header class="dialog-header">
            <div>
              <h2 id="delete-address-title">删除这条地址？</h2>
              <p>{{ addressToDelete?.receiverName }} · {{ addressToDelete?.detail }}</p>
            </div>
          </header>
          <p class="field-hint">删除采用逻辑删除。如果删除默认地址，下一条地址会自动成为默认地址。</p>
          <div class="dialog-actions">
            <button class="storefront-button storefront-button--ghost" type="button" @click="deleteDialogOpen = false">保留地址</button>
            <button class="storefront-button" type="button" :disabled="saving" @click="confirmDelete">
              {{ saving ? '正在删除…' : '确认删除' }}
            </button>
          </div>
        </section>
      </Transition>
    </Teleport>
  </AccountShell>
</template>

<style scoped>
.addresses-toolbar {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--store-line);
}

.page-alert {
  margin: 0 0 18px;
}

.addresses-toolbar p {
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.addresses-toolbar button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.address-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  padding-top: 24px;
}

.address-card {
  padding: 24px;
  background: rgb(251 248 244 / 74%);
}

.address-card-heading {
  display: flex;
  gap: 8px;
  align-items: center;
}

.address-card-heading span,
.address-card-heading em {
  padding: 4px 7px;
  font-size: 9px;
  font-style: normal;
}

.address-card-heading span {
  color: var(--store-walnut);
  background: rgb(122 86 61 / 9%);
}

.address-card-heading em {
  color: var(--store-moss);
  background: rgb(63 106 85 / 9%);
}

.address-card h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 28px;
  font-weight: 500;
}

.address-card p {
  min-height: 44px;
  margin: 12px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.75;
}

.address-card > small {
  display: block;
  margin-top: 10px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.address-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--store-line);
}

.default-check {
  align-self: end;
  min-height: 46px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 180ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dialog-enter-active,
.dialog-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
  transform: translate(-50%, -46%);
}

@media (max-width: 900px) {
  .address-list {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .addresses-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .addresses-toolbar button {
    width: 100%;
  }

  .dialog-enter-from,
  .dialog-leave-to {
    transform: translateY(24px);
  }
}
</style>
