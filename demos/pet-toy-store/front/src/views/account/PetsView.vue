<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PawPrint,
  Pencil,
  Plus,
  Trash2,
  X,
} from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { showToast } from '@/composables/useToast'
import { useAccountStore } from '@/store/modules/account'
import { uploadPetImage } from '@/api/files'
import dogPetImage from '@/assets/images/pets/dog.webp'
import catPetImage from '@/assets/images/pets/cat.webp'
import hamsterPetImage from '@/assets/images/pets/optimized/hamster-v2-800.webp'
import rabbitPetImage from '@/assets/images/pets/optimized/rabbit-1200.webp'
import birdPetImage from '@/assets/images/pets/optimized/bird-v2-828.webp'

const accountStore = useAccountStore()
const typeOptions = [
  { value: 1, label: '猫', image: catPetImage },
  { value: 2, label: '狗', image: dogPetImage },
  { value: 3, label: '仓鼠', image: hamsterPetImage },
  { value: 4, label: '兔', image: rabbitPetImage },
  { value: 5, label: '鸟', image: birdPetImage },
]
const sizeOptions = [
  { value: 1, label: '小型' },
  { value: 2, label: '中型' },
  { value: 3, label: '大型' },
]
const chewOptions = [
  { value: 1, label: '轻咬' },
  { value: 2, label: '中等' },
  { value: 3, label: '强咬' },
]
const typeImages = Object.fromEntries(typeOptions.map((item) => [item.label, item.image]))
const petList = computed(() => accountStore.pets)
const drawerOpen = ref(false)
const deleteOpen = ref(false)
const editingId = ref('')
const deletingId = ref('')
const saving = ref(false)
const avatarUploading = ref(false)
const switchingId = ref('')
const deleting = ref(false)
const form = reactive(createEmptyForm())
const errors = reactive({})
const datePickerOpen = ref(false)
const today = new Date()
today.setHours(0, 0, 0, 0)
const calendarCursor = ref(new Date(today.getFullYear(), today.getMonth(), 1))

const currentPet = computed(() => accountStore.currentPet)
const deleteTarget = computed(() => petList.value.find((pet) => pet.id === deletingId.value))
const formPreviewImage = computed(
  () => form.avatarUrl || typeImages[form.type] || catPetImage,
)
const calendarWeekdays = ['日', '一', '二', '三', '四', '五', '六']
const calendarLabel = computed(
  () => `${calendarCursor.value.getFullYear()} 年 ${calendarCursor.value.getMonth() + 1} 月`,
)
const calendarDays = computed(() => {
  const year = calendarCursor.value.getFullYear()
  const month = calendarCursor.value.getMonth()
  const offset = new Date(year, month, 1).getDay()
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, index - offset + 1)
    return {
      key: formatDateValue(date),
      date,
      day: date.getDate(),
      inMonth: date.getMonth() === month,
      selected: form.birthday === formatDateValue(date),
      disabled: date > today,
    }
  })
})

function createEmptyForm() {
  return {
    petName: '',
    type: '猫',
    breedName: '',
    birthday: '',
    size: '小型',
    chew: '轻咬',
    avatarUrl: '',
  }
}

function petAge(birthday) {
  if (!birthday) return '年龄未记录'
  const birth = new Date(`${birthday}T00:00:00`)
  const now = new Date()
  if (Number.isNaN(birth.getTime()) || birth > now) return '年龄待补充'
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth()
  if (now.getDate() < birth.getDate()) months -= 1
  if (months < 12) return `${Math.max(0, months)} 个月`
  const years = Math.floor(months / 12)
  const rest = months % 12
  return rest ? `${years} 岁 ${rest} 个月` : `${years} 岁`
}

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
}

function openCreate() {
  editingId.value = ''
  Object.assign(form, createEmptyForm())
  clearErrors()
  datePickerOpen.value = false
  drawerOpen.value = true
}

function openEdit(pet) {
  editingId.value = pet.id
  Object.assign(form, {
    petName: pet.petName,
    type: typeLabel(pet.petType),
    breedName: pet.breedName || '',
    birthday: pet.birthday || '',
    size: sizeLabel(pet.sizeLevel),
    chew: chewLabel(pet.chewLevel),
    avatarUrl: pet.avatarUrl || '',
  })
  clearErrors()
  datePickerOpen.value = false
  drawerOpen.value = true
}

function formatDateValue(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function openDatePicker() {
  if (form.birthday) {
    const [year, month] = form.birthday.split('-').map(Number)
    if (year && month) calendarCursor.value = new Date(year, month - 1, 1)
  } else {
    calendarCursor.value = new Date(today.getFullYear(), today.getMonth(), 1)
  }
  datePickerOpen.value = !datePickerOpen.value
}

function shiftCalendarMonth(delta) {
  calendarCursor.value = new Date(
    calendarCursor.value.getFullYear(),
    calendarCursor.value.getMonth() + delta,
    1,
  )
}

function selectBirthday(day) {
  if (day.disabled) return
  form.birthday = day.key
  delete errors.birthday
  datePickerOpen.value = false
}

function clearBirthday() {
  form.birthday = ''
  delete errors.birthday
  datePickerOpen.value = false
}

function chooseType(type) {
  form.type = type
}

async function uploadAvatar(event) {
  const file = event.target.files?.[0]
  if (!file || avatarUploading.value) return
  avatarUploading.value = true
  try {
    const result = await uploadPetImage(file)
    form.avatarUrl = result.url
    showToast('宠物头像已上传，保存档案后生效', 'success')
  } catch (error) {
    errors.avatarUrl = error?.message || '宠物头像上传失败'
  } finally {
    avatarUploading.value = false
    event.target.value = ''
  }
}

function validate() {
  clearErrors()
  if (!form.petName.trim()) errors.petName = '请输入宠物昵称'
  if (!form.type) errors.type = '请选择宠物类型'
  if (!form.size) errors.size = '请选择体型'
  if (!form.chew) errors.chew = '请选择咀嚼强度'
  if (form.birthday && !/^\d{4}-\d{2}-\d{2}$/.test(form.birthday)) {
    errors.birthday = '请按 YYYY-MM-DD 格式填写'
  }
  return Object.keys(errors).length === 0
}

async function savePet() {
  if (!validate()) return
  saving.value = true
  const payload = {
    petName: form.petName.trim(),
    petType: typeValue(form.type),
    breedName: form.breedName.trim() || null,
    birthday: form.birthday || null,
    sizeLevel: sizeValue(form.size),
    chewLevel: chewValue(form.chew),
    avatarUrl: form.avatarUrl.trim() || null,
  }
  try {
    if (editingId.value) {
      await accountStore.editPet(editingId.value, payload)
      showToast('宠物档案已更新', 'success')
    } else {
      await accountStore.addPet(payload)
      showToast('宠物档案已创建', 'success')
    }
    drawerOpen.value = false
  } catch (error) {
    errors.form = error?.message || '宠物档案保存失败'
  } finally {
    saving.value = false
  }
}

async function setCurrent(petId) {
  switchingId.value = petId
  try {
    await accountStore.makeCurrentPet(petId)
    showToast('当前宠物已切换', 'success')
  } catch (error) {
    showToast(error?.message || '当前宠物切换失败')
  } finally {
    switchingId.value = ''
  }
}

function requestDelete(pet) {
  deletingId.value = pet.id
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target) return
  deleting.value = true
  try {
    await accountStore.removePet(target.id)
    deleteOpen.value = false
    deletingId.value = ''
    showToast('宠物档案已删除', 'success')
  } catch (error) {
    showToast(error?.message || '宠物档案删除失败')
  } finally {
    deleting.value = false
  }
}

function typeValue(label) {
  return typeOptions.find((item) => item.label === label)?.value || 1
}

function sizeValue(label) {
  return sizeOptions.find((item) => item.label === label)?.value || 1
}

function chewValue(label) {
  return chewOptions.find((item) => item.label === label)?.value || 1
}

function typeLabel(value) {
  return typeOptions.find((item) => item.value === value)?.label || '宠物'
}

function sizeLabel(value) {
  return sizeOptions.find((item) => item.value === value)?.label || '体型未记录'
}

function chewLabel(value) {
  return chewOptions.find((item) => item.value === value)?.label || '咀嚼强度未记录'
}

function petImage(pet) {
  return pet.avatarUrl || typeImages[typeLabel(pet.petType)] || catPetImage
}

onMounted(async () => {
  try {
    await accountStore.loadPets()
  } catch (error) {
    errors.form = error?.message || '宠物档案加载失败'
  }
})
</script>

<template>
  <AccountShell
    active="pets"
    eyebrow="PET PROFILES"
    title="宠物档案。"
    description="记录体型、年龄和咀嚼习惯，让推荐与筛选更贴近每一只毛孩子。"
  >
    <div class="aw-toolbar">
      <div class="aw-toolbar-copy">
        <p>MY LITTLE FAMILY</p>
        <h2>{{ petList.length }} 份宠物档案</h2>
      </div>
      <div class="aw-toolbar-actions">
        <button class="aw-button primary" type="button" @click="openCreate">
          <Plus :size="16" aria-hidden="true" />
          新增宠物
        </button>
      </div>
    </div>

    <div v-if="petList.length" class="pet-grid">
      <article
        v-for="pet in petList"
        :key="pet.id"
        class="pet-card"
        :class="{ current: pet.isCurrent }"
      >
        <div class="pet-photo">
          <img :src="petImage(pet)" :alt="pet.petName" />
          <span v-if="pet.isCurrent">
            <Check :size="13" aria-hidden="true" />
            当前宠物
          </span>
        </div>
        <div class="pet-copy">
          <header>
            <div>
              <p>{{ typeLabel(pet.petType) }} · {{ sizeLabel(pet.sizeLevel) }}</p>
              <h3>{{ pet.petName }}</h3>
            </div>
            <span class="pet-mark">{{ pet.petName.slice(0, 1) }}</span>
          </header>
          <div class="pet-facts">
            <span>{{ pet.breedName || '品种未填写' }}</span>
            <span><CalendarDays :size="13" aria-hidden="true" />{{ petAge(pet.birthday) }}</span>
            <span>{{ chewLabel(pet.chewLevel) }}</span>
          </div>
          <p>商品推荐会优先匹配这份档案的类型、体型和咀嚼强度。</p>
          <footer>
            <button
              v-if="!pet.isCurrent"
              type="button"
              :disabled="switchingId === pet.id"
              @click="setCurrent(pet.id)"
            >
              {{ switchingId === pet.id ? '切换中…' : '设为当前' }}
            </button>
            <span v-else>商品推荐优先匹配</span>
            <div>
              <button type="button" aria-label="编辑宠物" @click="openEdit(pet)">
                <Pencil :size="15" />
              </button>
              <button type="button" aria-label="删除宠物" @click="requestDelete(pet)">
                <Trash2 :size="15" />
              </button>
            </div>
          </footer>
        </div>
      </article>
    </div>

    <div v-else class="aw-empty">
      <span class="aw-empty-icon"><PawPrint :size="34" aria-hidden="true" /></span>
      <h3>先建立第一份宠物档案。</h3>
      <p>类型、体型和咀嚼强度是推荐玩具的必要信息。</p>
      <button class="aw-button primary" type="button" @click="openCreate">新增宠物档案</button>
    </div>
  </AccountShell>

  <Transition name="aw-drawer">
    <div v-if="drawerOpen" class="aw-drawer-layer">
      <button
        class="aw-backdrop"
        type="button"
        aria-label="关闭宠物表单"
        @click="drawerOpen = false"
      ></button>
      <aside class="aw-drawer-panel pet-drawer-panel" aria-label="宠物档案表单">
        <header class="aw-drawer-header pet-drawer-header">
          <div>
            <p>PET PROFILE</p>
            <h2>{{ editingId ? '编辑宠物' : '新增宠物' }}</h2>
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

        <form
          id="pet-form"
          class="aw-drawer-body pet-form-body"
          novalidate
          @submit.prevent="savePet"
        >
          <div class="avatar-editor">
            <img :src="formPreviewImage" alt="宠物头像预览" />
            <div>
              <strong>宠物头像</strong>
              <span>上传一张清楚的照片，更容易认出它</span>
              <small v-if="errors.avatarUrl">{{ errors.avatarUrl }}</small>
              <label class="pet-upload-button">
                {{ avatarUploading ? '上传中…' : '上传图片' }}
                <input type="file" accept="image/*" :disabled="avatarUploading" @change="uploadAvatar" />
              </label>
            </div>
          </div>

          <div class="aw-form-grid two">
            <label class="aw-field" :class="{ 'has-error': errors.petName }">
              <span>昵称</span>
              <input v-model="form.petName" type="text" placeholder="例如：年糕" />
              <small v-if="errors.petName">{{ errors.petName }}</small>
            </label>
            <label class="aw-field">
              <span>品种<em>选填</em></span>
              <input v-model="form.breedName" type="text" placeholder="例如：英国短毛猫" />
            </label>
          </div>

          <div class="aw-field pet-date-field" :class="{ 'has-error': errors.birthday }">
            <span>出生日期<em>选填</em></span>
            <button class="date-trigger" type="button" @click="openDatePicker">
              <CalendarDays :size="17" aria-hidden="true" />
              <span :class="{ placeholder: !form.birthday }">{{ form.birthday || '选择出生日期' }}</span>
              <ChevronDown :size="16" aria-hidden="true" />
            </button>
            <button
              v-if="datePickerOpen"
              class="date-dismiss"
              type="button"
              aria-label="关闭日期选择"
              @click="datePickerOpen = false"
            ></button>
            <Transition name="date-pop">
              <div v-if="datePickerOpen" class="date-popover" @click.stop>
                <header>
                  <button type="button" aria-label="上个月" @click="shiftCalendarMonth(-1)">
                    <ChevronLeft :size="17" aria-hidden="true" />
                  </button>
                  <strong>{{ calendarLabel }}</strong>
                  <button type="button" aria-label="下个月" @click="shiftCalendarMonth(1)">
                    <ChevronRight :size="17" aria-hidden="true" />
                  </button>
                </header>
                <div class="calendar-weekdays" aria-hidden="true">
                  <span v-for="weekday in calendarWeekdays" :key="weekday">{{ weekday }}</span>
                </div>
                <div class="calendar-grid">
                  <button
                    v-for="day in calendarDays"
                    :key="day.key"
                    type="button"
                    :class="{ muted: !day.inMonth, selected: day.selected }"
                    :disabled="day.disabled"
                    @click="selectBirthday(day)"
                  >
                    {{ day.day }}
                  </button>
                </div>
                <footer>
                  <button type="button" @click="clearBirthday">清除日期</button>
                </footer>
              </div>
            </Transition>
            <small v-if="errors.birthday">{{ errors.birthday }}</small>
          </div>

          <div class="aw-field pet-type-field">
            <span>宠物类型</span>
            <div class="type-grid">
              <button
                v-for="type in typeOptions"
                :key="type.value"
                type="button"
                :class="{ active: form.type === type.label }"
                @click="chooseType(type.label)"
              >
                <img :src="type.image" :alt="type.label" />
                <span>{{ type.label }}</span>
              </button>
            </div>
            <small v-if="errors.type">{{ errors.type }}</small>
          </div>

          <div class="pet-choice-grid">
            <div class="aw-field">
              <span>体型</span>
              <div class="aw-choice-group">
                <button
                  v-for="size in sizeOptions"
                  :key="size.value"
                  class="aw-choice"
                  :class="{ active: form.size === size.label }"
                  type="button"
                  @click="form.size = size.label"
                >
                  {{ size.label }}
                </button>
              </div>
              <small v-if="errors.size">{{ errors.size }}</small>
            </div>

            <div class="aw-field">
              <span>咀嚼强度</span>
              <div class="aw-choice-group">
                <button
                  v-for="chew in chewOptions"
                  :key="chew.value"
                  class="aw-choice"
                  :class="{ active: form.chew === chew.label }"
                  type="button"
                  @click="form.chew = chew.label"
                >
                  {{ chew.label }}
                </button>
              </div>
              <small v-if="errors.chew">{{ errors.chew }}</small>
            </div>
          </div>

          <p v-if="errors.form" class="form-error">{{ errors.form }}</p>
        </form>

        <footer class="aw-drawer-footer pet-drawer-footer">
          <button class="aw-button soft" type="button" @click="drawerOpen = false">取消</button>
          <button class="aw-button primary" type="button" :disabled="saving" @click="savePet">
            {{ saving ? '保存中…' : '保存档案' }}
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
        aria-labelledby="delete-pet-title"
      >
        <span class="aw-modal-icon danger"><Trash2 :size="21" aria-hidden="true" /></span>
        <h2 id="delete-pet-title">删除「{{ deleteTarget?.petName }}」的档案？</h2>
        <p>
          删除后无法继续按这份档案做适配推荐。
          <template v-if="deleteTarget?.isCurrent && petList.length > 1">
            它会从剩余宠物中自动补选一只作为当前宠物。
          </template>
        </p>
        <div class="aw-modal-actions">
          <button class="aw-button soft" type="button" @click="deleteOpen = false">保留档案</button>
          <button class="aw-button danger" type="button" :disabled="deleting" @click="confirmDelete">
            {{ deleting ? '删除中…' : '确认删除' }}
          </button>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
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

.pet-drawer-panel {
  max-width: 640px;
  width: min(96vw, 640px);
}

.pet-drawer-header {
  padding: 34px 32px 26px;
}

.pet-drawer-header p {
  margin-bottom: 8px;
}

.pet-form-body {
  display: flex;
  flex-direction: column;
  gap: 30px;
  padding: 34px 32px;
}

.pet-form-body .aw-field > span {
  line-height: 1.45;
  margin-bottom: 14px;
}

.pet-drawer-footer {
  padding: 20px 30px 28px;
}

.pet-choice-grid {
  display: grid;
  gap: 26px;
  grid-template-columns: 1fr 1fr;
}

.pet-date-field {
  position: relative;
}

.date-trigger {
  align-items: center;
  background: #fffdf8;
  border: 1px solid transparent;
  border-radius: 9px;
  color: var(--ink);
  cursor: pointer;
  display: grid;
  font: inherit;
  font-size: 16px;
  font-weight: 500;
  gap: 9px;
  grid-template-columns: auto 1fr auto;
  min-height: 50px;
  padding: 0 13px;
  text-align: left;
  width: 100%;
}

.date-trigger > span.placeholder {
  color: #52616a;
}

.date-trigger > svg:first-child {
  color: var(--coral-ink);
}

.date-trigger > svg:last-child {
  color: var(--muted-ink);
}

.date-dismiss {
  background: transparent;
  border: 0;
  inset: 0;
  position: fixed;
  z-index: 8;
}

.date-popover {
  background: #fffdf8;
  border: 1px solid var(--line);
  border-radius: 14px;
  box-shadow: 0 18px 44px rgba(37, 54, 69, 0.14);
  left: 0;
  padding: 14px;
  position: absolute;
  top: calc(100% + 8px);
  width: min(340px, calc(100vw - 60px));
  z-index: 9;
}

.date-popover header {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.date-popover header button {
  align-items: center;
  background: var(--canvas);
  border: 0;
  border-radius: 50%;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 32px;
  justify-content: center;
  width: 32px;
}

.date-popover header strong {
  font-size: 13px;
}

.calendar-weekdays,
.calendar-grid {
  display: grid;
  gap: 3px;
  grid-template-columns: repeat(7, 1fr);
  margin-top: 12px;
}

.calendar-weekdays span {
  color: var(--muted-ink);
  font-size: 11px;
  text-align: center;
}

.calendar-grid button {
  align-items: center;
  aspect-ratio: 1;
  background: transparent;
  border: 0;
  border-radius: 50%;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 12px;
  justify-content: center;
}

.calendar-grid button:hover:not(:disabled) {
  background: var(--canvas);
}

.calendar-grid button.muted {
  color: #6d777d;
}

.calendar-grid button.selected {
  background: var(--ink);
  color: #fff;
}

.calendar-grid button:disabled {
  color: #c7c9c5;
  cursor: not-allowed;
}

.date-popover footer {
  border-top: 1px solid var(--line);
  margin-top: 10px;
  padding-top: 10px;
  text-align: right;
}

.date-popover footer button {
  background: transparent;
  border: 0;
  color: var(--coral-ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  font-weight: 900;
}

.date-pop-enter-active,
.date-pop-leave-active {
  transition:
    opacity 140ms ease,
    transform 160ms ease;
}

.date-pop-enter-from,
.date-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 640px) {
  .date-popover {
    bottom: 92px;
    left: 20px;
    max-height: calc(100dvh - 190px);
    overflow-y: auto;
    overscroll-behavior: contain;
    position: fixed;
    right: 20px;
    top: auto;
    width: auto;
    z-index: 12;
  }
}

.pet-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 30px;
}

.pet-card {
  background: #fffdf8;
  border: 1px solid transparent;
  border-radius: 18px;
  min-width: 0;
  overflow: hidden;
}

.pet-card.current {
  border-color: var(--mint);
}

.pet-photo {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  position: relative;
}

.pet-photo img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.pet-photo > span {
  align-items: center;
  background: var(--sun);
  border-radius: 999px;
  color: var(--ink);
  display: flex;
  font-size: 11px;
  font-weight: 900;
  gap: 4px;
  left: 14px;
  padding: 7px 10px;
  position: absolute;
  top: 14px;
}

.pet-copy {
  padding: 18px;
}

.pet-copy > header {
  align-items: flex-start;
  display: flex;
  justify-content: space-between;
}

.pet-copy header p {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  margin: 0 0 5px;
}

.pet-copy h3 {
  font-size: 25px;
  margin: 0;
}

.pet-mark {
  align-items: center;
  background: var(--canvas);
  border-radius: 50%;
  display: flex;
  font-size: 14px;
  font-weight: 900;
  height: 38px;
  justify-content: center;
  width: 38px;
}

.pet-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 15px;
}

.pet-facts span {
  align-items: center;
  background: var(--canvas);
  border-radius: 999px;
  color: var(--muted-ink);
  display: inline-flex;
  font-size: 11px;
  gap: 4px;
  padding: 6px 9px;
}

.pet-copy > p {
  color: var(--muted-ink);
  font-size: 12px;
  line-height: 1.65;
  margin: 14px 0 20px;
}

.pet-copy > footer {
  align-items: center;
  border-top: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  padding-top: 13px;
}

.pet-copy > footer > button {
  background: transparent;
  border: 0;
  color: var(--coral-ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  font-weight: 900;
  padding: 5px 0;
}

.pet-copy > footer > span {
  color: #2f6f67;
  font-size: 11px;
}

.pet-copy > footer div {
  display: flex;
  gap: 7px;
}

.pet-copy > footer div button {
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

.avatar-editor {
  align-items: center;
  background: #fffdf8;
  border-radius: 12px;
  display: flex;
  gap: 18px;
  padding: 18px;
}

.avatar-editor img {
  border-radius: 12px;
  height: 88px;
  object-fit: cover;
  width: 88px;
}

.pet-upload-button {
  align-items: center;
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  display: inline-flex;
  font-size: 12px;
  font-weight: 900;
  justify-content: center;
  min-height: 42px;
  padding: 0 15px;
  width: fit-content;
}

.pet-upload-button input {
  display: none;
}

.avatar-editor strong,
.avatar-editor span {
  display: block;
}

.avatar-editor strong {
  font-size: 13px;
}

.avatar-editor span {
  color: var(--muted-ink);
  font-size: 11px;
  line-height: 1.5;
  margin: 6px 0 12px;
}

.avatar-editor small {
  color: var(--coral-ink);
  display: block;
  font-size: 11px;
  margin: -4px 0 10px;
}

.type-grid {
  display: grid;
  gap: 7px;
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.type-grid button {
  background: #fffdf8;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--muted-ink);
  cursor: pointer;
  min-width: 0;
  overflow: hidden;
  padding: 0 0 8px;
}

.type-grid button.active {
  border-color: var(--ink);
  color: var(--ink);
}

.type-grid img {
  aspect-ratio: 1;
  display: block;
  object-fit: cover;
  width: 100%;
}

.type-grid span {
  display: block;
  font-size: 11px;
  font-weight: 900;
  margin-top: 7px;
}

@media (max-width: 1280px) {
  .pet-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .pet-drawer-panel {
    max-width: none;
    width: 100%;
  }

  .pet-drawer-header {
    padding: 30px 20px 24px;
  }

  .pet-form-body {
    gap: 26px;
    padding: 28px 20px;
  }

  .avatar-editor {
    gap: 15px;
    padding: 16px;
  }

  .pet-drawer-footer {
    padding: 16px 18px 20px;
  }

  .pet-choice-grid {
    grid-template-columns: 1fr;
  }

  .pet-grid {
    grid-template-columns: 1fr;
  }

  .type-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
