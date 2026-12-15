<script setup>
import { onMounted, reactive, ref } from 'vue'
import { MapPin, Phone, Save, Store, Timer } from '@lucide/vue'
import { getAdminStore, updateAdminStore } from '@/api/operations/store'

const formRef = ref()
const saving = ref(false)
const loading = ref(false)
const original = ref(null)
const form = reactive({
  storeName: '',
  phone: '',
  addressText: '',
  businessHours: '',
  pickupNotice: '',
})

const rules = {
  storeName: [{ required: true, message: '请输入门店名称', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  addressText: [{ required: true, message: '请输入门店地址', trigger: 'blur' }],
  businessHours: [{ required: true, message: '请输入营业时间', trigger: 'blur' }],
}

function applyStore(store) {
  original.value = { ...store }
  Object.assign(form, {
    storeName: store.storeName,
    phone: store.phone,
    addressText: store.addressText,
    businessHours: store.businessHours,
    pickupNotice: store.pickupNotice || '',
  })
}

async function loadStore() {
  loading.value = true
  try {
    applyStore(await getAdminStore())
  } catch (error) {
    ElMessage.error(error?.message || '门店信息加载失败')
  } finally {
    loading.value = false
  }
}

async function saveStore() {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    applyStore(await updateAdminStore({ ...form }))
    ElMessage.success('门店信息已保存')
  } catch (error) {
    ElMessage.error(error?.message || '门店信息保存失败')
  } finally {
    saving.value = false
  }
}

function resetForm() {
  if (original.value) {
    applyStore(original.value)
    formRef.value?.clearValidate()
  }
}

onMounted(loadStore)
</script>

<template>
  <div class="store-page">
    <section v-loading="loading" class="store-card">
      <div class="store-summary">
        <span class="store-mark"><Store :size="26" aria-hidden="true" /></span>
        <div>
          <p>唯一自提门店</p>
          <h1>{{ form.storeName || '门店信息读取中' }}</h1>
          <span>修改后的门店信息只影响新订单，历史订单继续使用原门店快照。</span>
        </div>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="store-form">
        <div class="form-grid">
          <el-form-item label="门店名称" prop="storeName">
            <el-input v-model="form.storeName" maxlength="128">
              <template #prefix><Store :size="16" aria-hidden="true" /></template>
            </el-input>
          </el-form-item>
          <el-form-item label="联系电话" prop="phone">
            <el-input v-model="form.phone" maxlength="32">
              <template #prefix><Phone :size="16" aria-hidden="true" /></template>
            </el-input>
          </el-form-item>
          <el-form-item label="门店地址" prop="addressText" class="span-full">
            <el-input v-model="form.addressText" maxlength="512">
              <template #prefix><MapPin :size="16" aria-hidden="true" /></template>
            </el-input>
          </el-form-item>
          <el-form-item label="营业时间" prop="businessHours">
            <el-input v-model="form.businessHours" maxlength="128">
              <template #prefix><Timer :size="16" aria-hidden="true" /></template>
            </el-input>
          </el-form-item>
          <el-form-item label="自提说明" class="span-full">
            <el-input
              v-model="form.pickupNotice"
              type="textarea"
              :rows="4"
              maxlength="512"
              show-word-limit
            />
          </el-form-item>
        </div>
      </el-form>

      <footer class="store-actions">
        <el-button :disabled="loading" @click="resetForm">重置</el-button>
        <el-button type="primary" :loading="saving" @click="saveStore">
          <Save :size="15" aria-hidden="true" />
          保存门店信息
        </el-button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.store-page {
  max-width: 980px;
}

.store-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 24px;
}

.store-summary {
  align-items: flex-start;
  border-bottom: 1px solid var(--admin-border-lighter);
  display: flex;
  gap: 16px;
  padding-bottom: 22px;
}

.store-mark {
  align-items: center;
  background: var(--el-color-primary-light-9);
  border-radius: 12px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  flex: 0 0 50px;
  height: 50px;
  justify-content: center;
}

.store-summary p {
  color: #a84330;
  font-size: 11px;
  font-weight: 600;
  margin: 0 0 5px;
}

.store-summary h1 {
  font-size: 22px;
  margin: 0;
}

.store-summary div > span {
  color: var(--admin-text-secondary);
  display: block;
  font-size: 12px;
  margin-top: 7px;
}

.store-form {
  padding-top: 22px;
}

.form-grid {
  display: grid;
  gap: 16px 20px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.span-full {
  grid-column: 1 / -1;
}

.store-actions {
  border-top: 1px solid var(--admin-border-lighter);
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 6px;
  padding-top: 18px;
}
</style>
