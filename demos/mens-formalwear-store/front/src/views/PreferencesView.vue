<template>
  <AccountShell
    eyebrow="FIT PROFILE / 正装偏好"
    title="你的正装偏好档案"
    description="身高、体重和版型偏好会用于尺码建议预填，最终尺码仍由你确认。"
  >
    <form class="preference-card portal-panel" @submit.prevent="savePreferences">
      <div class="portal-section-head">
        <h2>身体与版型</h2>
        <p>身高、体重和版型偏好会作为尺码助手的默认参考。</p>
      </div>
      <div class="portal-form-grid preference-form">
        <label class="portal-field">
          <span>身高 / cm</span>
          <input
            v-model.number="form.height"
            class="portal-input"
            type="number"
            min="150"
            max="210"
          />
          <small v-if="errors.height" class="portal-field-error">{{ errors.height }}</small>
        </label>
        <label class="portal-field">
          <span>体重 / kg</span>
          <input
            v-model.number="form.weight"
            class="portal-input"
            type="number"
            min="40"
            max="150"
          />
          <small v-if="errors.weight" class="portal-field-error">{{ errors.weight }}</small>
        </label>
        <div class="portal-field is-full">
          <span>版型偏好</span>
          <div class="portal-choice-row">
            <button
              v-for="fit in fitOptions"
              :key="fit.id"
              type="button"
              :class="{ active: form.fitPreference === fit.id }"
              @click="form.fitPreference = fit.id"
            >
              {{ fit.name }}
            </button>
          </div>
        </div>
        <label class="portal-field is-full">
          <span>颜色偏好</span>
          <input v-model.trim="form.colorPreference" class="portal-input" />
        </label>
      </div>

      <div class="portal-section-head size-head">
        <h2>分类常用尺码</h2>
        <p>每个分类可以保存一个常用尺码，用于尺码助手预填。</p>
      </div>
      <div class="size-preference-list">
        <label v-for="item in form.sizes" :key="item.category" class="portal-field">
          <span>{{ item.category }}</span>
          <input v-model.trim="item.size" class="portal-input" maxlength="8" />
        </label>
      </div>

      <footer>
        <button
          class="portal-button portal-button-primary"
          type="submit"
          :disabled="submitting"
        >
          {{ submitting ? '正在保存' : '保存偏好' }}
        </button>
      </footer>
    </form>
  </AccountShell>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'

import AccountShell from '@/components/account/AccountShell.vue'
import { useToast } from '@/composables/useToast'
import { getCustomerDictionaries } from '@/api/catalog/dictionaries'
import {
  getCustomerPreferences,
  saveCustomerPreferences,
} from '@/api/account/preferences'

const { showToast } = useToast()
const fitOptions = ref([])
const submitting = ref(false)
const sizeCategories = [
  { categoryId: 1, category: '西服套装' },
  { categoryId: 2, category: '单西' },
  { categoryId: 4, category: '衬衫' },
]
const form = reactive({
  height: null,
  weight: null,
  fitPreference: null,
  colorPreference: '',
  sizes: sizeCategories.map((item) => ({ ...item, size: '' })),
})
const errors = reactive({ height: '', weight: '' })

document.title = '正装偏好 · 正式男士正装'

async function loadFitOptions() {
  const rows = await getCustomerDictionaries('FIT')
  fitOptions.value = rows.map((item) => ({
    id: Number(item.id),
    code: item.itemCode,
    name: item.itemName,
  }))
}

async function loadPreferences() {
  const preference = await getCustomerPreferences()
  form.height = preference.heightCm
  form.weight = preference.weightKg
  const savedFitId = Number(preference.fitPreferenceId)
  form.fitPreference = fitOptions.value.some((item) => item.id === savedFitId)
    ? savedFitId
    : (fitOptions.value.find((item) => item.code === 'STANDARD')?.id ??
      fitOptions.value[0]?.id ??
      null)
  form.colorPreference = preference.colorPreferenceText || ''
  const savedSizes = new Map(
    (preference.sizes || []).map((item) => [String(item.categoryId), item.sizeName]),
  )
  form.sizes = sizeCategories.map((item) => ({
    ...item,
    size: savedSizes.get(String(item.categoryId)) || '',
  }))
}

async function savePreferences() {
  errors.height = form.height >= 150 && form.height <= 210 ? '' : '身高应在 150–210 cm 之间'
  errors.weight = form.weight >= 40 && form.weight <= 150 ? '' : '体重应在 40–150 kg 之间'
  if (errors.height || errors.weight) {
    return
  }
  try {
    submitting.value = true
    await saveCustomerPreferences({
      heightCm: form.height,
      weightKg: form.weight,
      fitPreferenceId: form.fitPreference,
      colorPreferenceText: form.colorPreference,
      sizes: form.sizes
        .filter((item) => item.size)
        .map((item) => ({ categoryId: item.categoryId, sizeName: item.size })),
    })
    showToast('正装偏好已保存')
  } catch (error) {
    showToast(
      error?.response?.data?.message ??
        error?.data?.message ??
        '偏好保存失败，请稍后重试',
      'error',
    )
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    await loadFitOptions()
    await loadPreferences()
  } catch {
    showToast('偏好档案加载失败，请稍后重试', 'error')
  }
})
</script>

<style scoped>
.preference-card {
  padding: 32px;
}

.preference-form {
  margin-top: 26px;
}

.size-head {
  margin-top: 38px;
}

.size-preference-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  margin-top: 24px;
}

.preference-card footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 30px;
  padding-top: 22px;
  border-top: 1px solid var(--portal-line);
}

@media (max-width: 900px) {
  .preference-card {
    padding: 22px 18px;
  }

  .size-preference-list {
    grid-template-columns: 1fr;
  }
}
</style>
