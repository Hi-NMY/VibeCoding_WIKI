<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ImagePlus, Plus, Save, Trash2, X } from '@lucide/vue'
import { getCategories } from '@/api/catalog/categories'
import { getTags } from '@/api/catalog/tags'
import {
  createProduct,
  getProduct,
  updateProduct,
} from '@/api/catalog/products'
import { uploadProductImage } from '@/api/files'

const route = useRoute()
const router = useRouter()
const formRef = ref()
const saving = ref(false)
const imageUploading = ref(false)
const isEditing = computed(() => Boolean(route.params.productId))
const categories = ref([])
const availableTags = ref([])
const tagGroups = { 1: 'size', 2: 'age', 3: 'chew', 4: 'material', 5: 'interaction' }
const petLabels = { 1: '猫', 2: '狗', 3: '仓鼠', 4: '兔', 5: '鸟' }
const petValues = Object.fromEntries(Object.entries(petLabels).map(([key, value]) => [value, Number(key)]))
const specs = ref([])
const skus = ref([])
const batch = reactive({ price: '', stock: '', threshold: 5 })

const form = reactive({
  name: '',
  subtitle: '',
  category: '',
  petTypes: [],
  material: [],
  size: [],
  age: [],
  chew: [],
  interaction: [],
  detail: '',
  shelfStatus: 1,
  lowStockThreshold: 5,
  mainImageUrl: '',
  imageUrls: [],
})

const rules = {
  name: [
    { required: true, message: '请输入商品名称', trigger: 'blur' },
    { min: 2, max: 120, message: '商品名称应为 2 至 120 个字符', trigger: 'blur' },
  ],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  petTypes: [{ type: 'array', required: true, message: '请选择适配宠物', trigger: 'change' }],
}

const skuColumns = computed(() =>
  specs.value.map((spec) => ({ key: spec.id, label: spec.name })),
)

function buildSkus() {
  const validSpecs = specs.value.filter((spec) => spec.name.trim() && spec.values.length)
  if (!validSpecs.length) {
    skus.value = []
    return
  }
  const combinations = validSpecs.reduce(
    (result, spec) =>
      result.flatMap((items) => spec.values.map((value) => [...items, { name: spec.name, value }])),
    [[]],
  )
  if (combinations.length > 100) {
    skus.value = []
    ElMessage.warning('SKU 组合最多 100 个，请减少规格值后再保存')
    return
  }
  skus.value = combinations.map((selection, index) => {
    const existing = skus.value[index]
    return {
      key: `${index}-${selection.map((item) => item.value).join('-')}`,
      selection,
      price: existing?.price || '',
      stock: existing?.stock ?? 0,
      threshold: existing?.threshold ?? form.lowStockThreshold,
      enabled: existing?.enabled ?? true,
      imageUrl: existing?.imageUrl || '',
    }
  })
}

function addSpec() {
  if (specs.value.length >= 3) {
    ElMessage.warning('最多设置 3 个规格维度')
    return
  }
  specs.value.push({ id: Date.now(), name: '', values: [] })
}

function removeSpec(specId) {
  specs.value = specs.value.filter((spec) => spec.id !== specId)
  buildSkus()
}

function addSpecValue(spec, event) {
  const value = event.target.value.trim()
  if (!value) return
  if (spec.values.includes(value)) {
    ElMessage.warning('该规格值已经存在')
    return
  }
  spec.values.push(value)
  event.target.value = ''
  buildSkus()
}

function removeSpecValue(spec, value) {
  spec.values = spec.values.filter((item) => item !== value)
  buildSkus()
}

function applyBatch() {
  skus.value = skus.value.map((sku) => ({
    ...sku,
    price: batch.price !== '' ? String(batch.price) : sku.price,
    stock: batch.stock !== '' ? Number(batch.stock) : sku.stock,
    threshold: batch.threshold !== '' ? Number(batch.threshold) : sku.threshold,
  }))
  ElMessage.success('批量填写已应用到全部 SKU')
}

function toggleSku(sku) {
  sku.enabled = !sku.enabled
}

async function saveProduct() {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!skus.value.length) {
    ElMessage.warning('至少需要生成一个 SKU')
    return
  }
  saving.value = true
  const tagIds = availableTags.value
    .filter((tag) => form[tagGroups[tag.tagType]]?.includes(tag.tagName))
    .map((tag) => tag.id)
  const payload = {
    categoryId: form.category,
    productName: form.name.trim(),
    subtitle: form.subtitle.trim() || null,
    mainImageUrl: form.mainImageUrl || null,
    detailText: form.detail.trim() || null,
    shelfStatus: form.shelfStatus,
    petTypes: form.petTypes.map((item) => petValues[item]),
    tagIds,
    imageUrls: form.imageUrls.length
      ? form.imageUrls
      : form.mainImageUrl
        ? [form.mainImageUrl]
        : [],
    specs: specs.value
      .filter((spec) => spec.name.trim() && spec.values.length)
      .map((spec, index) => ({
        id: spec.persisted ? spec.id : null,
        specName: spec.name.trim(),
        sortNo: (index + 1) * 10,
        values: spec.values.map((value, valueIndex) => ({
          valueName: value,
          imageUrl: null,
          sortNo: (valueIndex + 1) * 10,
        })),
      })),
    skus: skus.value.map((sku) => ({
      id: sku.id || null,
      price: Number(sku.price),
      stock: Number(sku.stock),
      lowStockThreshold: Number(sku.threshold),
      imageUrl: sku.imageUrl || null,
      status: sku.enabled ? 1 : 2,
      specValues: sku.selection.map((item) => ({
        specName: item.name,
        valueName: item.value,
      })),
    })),
  }
  try {
    if (isEditing.value) await updateProduct(route.params.productId, payload)
    else await createProduct(payload)
    saving.value = false
    ElMessage.success(isEditing.value ? '商品已保存' : '商品已创建')
    router.push('/admin/products')
  } catch (error) {
    ElMessage.error(error?.message || '商品保存失败')
  } finally {
    saving.value = false
  }
}

async function loadEditor() {
  try {
    const [categoryList, tagList] = await Promise.all([
      getCategories({ status: 1 }),
      getTags({ status: 1 }),
    ])
    categories.value = categoryList
    availableTags.value = tagList
    if (!isEditing.value) {
      form.category = categoryList[0]?.id || ''
      buildSkus()
      return
    }
    const detail = await getProduct(route.params.productId)
    form.name = detail.productName
    form.subtitle = detail.subtitle || ''
    form.category = detail.categoryId
    form.petTypes = detail.petTypes.map((value) => petLabels[value]).filter(Boolean)
    form.detail = detail.detailText || ''
    form.shelfStatus = detail.shelfStatus
    form.mainImageUrl = detail.mainImageUrl || ''
    form.imageUrls = detail.imageUrls || []
    for (const key of ['size', 'age', 'chew', 'material', 'interaction']) form[key] = []
    detail.tagIds.forEach((tagId) => {
      const tag = tagList.find((item) => item.id === tagId)
      if (tag && tagGroups[tag.tagType]) form[tagGroups[tag.tagType]].push(tag.tagName)
    })
    specs.value = detail.specs.map((spec) => ({
      id: spec.id,
      persisted: true,
      name: spec.specName,
      values: spec.values.map((item) => item.valueName),
    }))
    skus.value = detail.skus.map((sku) => ({
      id: sku.id,
      key: sku.id,
      selection: sku.specValues.map((item) => ({
        name: item.specName,
        value: item.valueName,
      })),
      price: sku.price,
      stock: sku.stock,
      threshold: sku.lowStockThreshold,
      enabled: sku.status === 1,
      imageUrl: sku.imageUrl || '',
    }))
  } catch (error) {
    ElMessage.error(error?.message || '商品编辑数据加载失败')
  }
}

onMounted(loadEditor)

function tagOptions(type) {
  return availableTags.value
    .filter((tag) => Number(tag.tagType) === Number(type))
    .map((tag) => tag.tagName)
}

async function uploadMainImage({ file }) {
  if (imageUploading.value) return
  imageUploading.value = true
  try {
    const result = await uploadProductImage(file)
    form.mainImageUrl = result.url
    form.imageUrls = [result.url, ...form.imageUrls.filter((url) => url !== result.url)]
    ElMessage.success('商品主图已上传')
  } catch (error) {
    ElMessage.error(error?.message || '商品主图上传失败')
  } finally {
    imageUploading.value = false
  }
}

async function uploadGalleryImage({ file }) {
  if (imageUploading.value) return
  imageUploading.value = true
  try {
    const result = await uploadProductImage(file)
    if (!form.imageUrls.includes(result.url)) form.imageUrls.push(result.url)
    ElMessage.success('商品图片已上传')
  } catch (error) {
    ElMessage.error(error?.message || '商品图片上传失败')
  } finally {
    imageUploading.value = false
  }
}

async function uploadSkuImage({ file, row }) {
  try {
    const result = await uploadProductImage(file)
    row.imageUrl = result.url
    ElMessage.success('SKU 图片已上传')
  } catch (error) {
    ElMessage.error(error?.message || 'SKU 图片上传失败')
  }
}

function removeGalleryImage(url) {
  form.imageUrls = form.imageUrls.filter((item) => item !== url)
  if (form.mainImageUrl === url) form.mainImageUrl = form.imageUrls[0] || ''
}
</script>

<template>
  <div class="admin-page product-editor">
    <header class="editor-actions">
      <RouterLink class="back-link" to="/admin/products">
        <ArrowLeft :size="16" aria-hidden="true" />
        返回商品列表
      </RouterLink>
      <div>
        <span>{{ skus.length }} 个 SKU</span>
        <el-button @click="formRef?.resetFields()">重置</el-button>
        <el-button type="primary" :loading="saving" @click="saveProduct">
          <Save :size="15" aria-hidden="true" />
          保存商品
        </el-button>
      </div>
    </header>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <section class="admin-panel form-section">
        <header class="section-head">
          <div>
            <p>BASIC INFO</p>
            <h2>基础信息</h2>
          </div>
        </header>
        <div class="form-grid">
          <el-form-item label="商品名称" prop="name" class="span-2">
            <el-input v-model="form.name" maxlength="120" show-word-limit placeholder="请输入商品名称" />
          </el-form-item>
          <el-form-item label="副标题">
            <el-input v-model="form.subtitle" maxlength="255" placeholder="一句话说明商品特点" />
          </el-form-item>
          <el-form-item label="分类" prop="category">
            <el-select v-model="form.category" placeholder="请选择分类">
              <el-option
                v-for="category in categories"
                :key="category.id"
                :label="category.categoryName"
                :value="category.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="适配宠物" prop="petTypes" class="span-2">
            <el-checkbox-group v-model="form.petTypes">
              <el-checkbox v-for="pet in ['猫', '狗', '仓鼠', '兔', '鸟']" :key="pet" :value="pet">
                {{ pet }}
              </el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item label="商品主图" class="span-2">
            <div class="image-field">
              <img v-if="form.mainImageUrl" :src="form.mainImageUrl" alt="商品主图" />
              <el-input v-model="form.mainImageUrl" placeholder="填写图片 URL 或上传" />
              <el-upload
                :show-file-list="false"
                :http-request="uploadMainImage"
                accept="image/*"
              >
                <el-button :loading="imageUploading">
                  <ImagePlus :size="15" />
                  上传主图
                </el-button>
              </el-upload>
            </div>
          </el-form-item>
          <el-form-item label="商品图片" class="span-2">
            <div class="gallery-field">
              <div v-for="url in form.imageUrls" :key="url" class="gallery-item">
                <img :src="url" alt="商品图片" />
                <button type="button" aria-label="移除商品图片" @click="removeGalleryImage(url)">
                  <X :size="13" />
                </button>
              </div>
              <el-upload
                :show-file-list="false"
                :http-request="uploadGalleryImage"
                accept="image/*"
              >
                <el-button :loading="imageUploading">
                  <ImagePlus :size="15" />
                  添加图片
                </el-button>
              </el-upload>
            </div>
          </el-form-item>
          <el-form-item label="商品详情" class="span-full">
            <el-input
              v-model="form.detail"
              type="textarea"
              :rows="4"
              maxlength="1000"
              show-word-limit
              placeholder="填写材质、玩法与使用说明"
            />
          </el-form-item>
        </div>
      </section>

      <section class="admin-panel form-section">
        <header class="section-head">
          <div>
            <p>FIT TAGS</p>
            <h2>适配标签</h2>
          </div>
          <span>帮助用户按宠物特征筛选</span>
        </header>
        <div class="form-grid">
          <el-form-item label="材质">
            <el-select v-model="form.material" multiple collapse-tags>
              <el-option v-for="item in tagOptions(4)" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="体型">
            <el-select v-model="form.size" multiple collapse-tags>
              <el-option v-for="item in tagOptions(1)" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="年龄段">
            <el-select v-model="form.age" multiple collapse-tags>
              <el-option v-for="item in tagOptions(2)" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="咀嚼强度">
            <el-select v-model="form.chew" multiple collapse-tags>
              <el-option v-for="item in tagOptions(3)" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="互动方式">
            <el-select v-model="form.interaction" multiple collapse-tags>
              <el-option v-for="item in tagOptions(5)" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </div>
      </section>

      <section class="admin-panel form-section">
        <header class="section-head">
          <div>
            <p>SPECS & SKU</p>
            <h2>规格与 SKU</h2>
          </div>
          <el-button @click="addSpec">
            <Plus :size="15" aria-hidden="true" />
            增加规格维度
          </el-button>
        </header>

        <div class="spec-list">
          <div v-for="spec in specs" :key="spec.id" class="spec-row">
            <el-input v-model="spec.name" placeholder="规格名，例如颜色" />
            <div class="spec-values">
              <el-tag
                v-for="value in spec.values"
                :key="value"
                closable
                @close="removeSpecValue(spec, value)"
              >
                {{ value }}
              </el-tag>
              <input
                class="spec-value-input"
                type="text"
                placeholder="输入规格值后回车"
                @keyup.enter="addSpecValue(spec, $event)"
              />
            </div>
            <el-button text type="danger" @click="removeSpec(spec.id)">
              <Trash2 :size="15" aria-hidden="true" />
            </el-button>
          </div>
        </div>

        <div class="batch-row">
          <strong>批量填写</strong>
          <label class="batch-field">
            <span>售价</span>
            <el-input-number v-model="batch.price" :min="0" :precision="2" />
          </label>
          <label class="batch-field">
            <span>库存</span>
            <el-input-number v-model="batch.stock" :min="0" />
          </label>
          <label class="batch-field">
            <span>低库存阈值</span>
            <el-input-number v-model="batch.threshold" :min="0" />
          </label>
          <el-button @click="applyBatch">应用到全部 SKU</el-button>
        </div>

        <el-table :data="skus" row-key="key" class="sku-table">
          <el-table-column
            v-for="column in skuColumns"
            :key="column.key"
            :label="column.label"
            min-width="180"
          >
            <template #default="{ row }">
              {{ row.selection.find((item) => item.name === column.label)?.value }}
            </template>
          </el-table-column>
          <el-table-column label="售价" width="170">
            <template #default="{ row }">
              <el-input-number v-model="row.price" :min="0" :precision="2" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="图片" width="120" align="center">
            <template #default="{ row }">
              <div class="sku-image-cell">
                <img v-if="row.imageUrl" :src="row.imageUrl" alt="SKU 图片" />
                <el-upload
                  :show-file-list="false"
                  :http-request="(options) => uploadSkuImage({ ...options, row })"
                  accept="image/*"
                >
                  <el-button text type="primary">
                    <ImagePlus :size="14" />
                    {{ row.imageUrl ? '替换' : '上传' }}
                  </el-button>
                </el-upload>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="库存" width="160">
            <template #default="{ row }">
              <el-input-number v-model="row.stock" :min="0" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="低库存阈值" width="170">
            <template #default="{ row }">
              <el-input-number v-model="row.threshold" :min="0" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="130" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.enabled"
                inline-prompt
                active-text="启"
                inactive-text="停"
                @change="toggleSku(row)"
              />
            </template>
          </el-table-column>
        </el-table>
      </section>

      <section class="admin-panel form-section">
        <header class="section-head">
          <div>
            <p>SALES SETTINGS</p>
            <h2>销售设置</h2>
          </div>
        </header>
        <div class="form-grid sales-grid">
          <el-form-item label="上架状态">
            <el-radio-group v-model="form.shelfStatus">
              <el-radio :value="1">上架</el-radio>
              <el-radio :value="2">下架</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="默认低库存阈值">
            <el-input-number v-model="form.lowStockThreshold" :min="0" controls-position="right" />
          </el-form-item>
        </div>
      </section>
    </el-form>
  </div>
</template>

<style scoped>
.editor-actions {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.product-editor {
  gap: 24px;
}

.editor-actions > div {
  align-items: center;
  display: flex;
  gap: 10px;
}

.editor-actions > div > span {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-right: 6px;
}

.back-link {
  align-items: center;
  color: var(--admin-text-regular);
  display: inline-flex;
  font-size: 12px;
  gap: 6px;
  text-decoration: none;
}

.form-section {
  display: grid;
  gap: 20px;
  padding: 22px 24px;
  scroll-margin-top: 92px;
}

.section-head {
  align-items: center;
  display: flex;
  justify-content: space-between;
  min-height: 58px;
  padding-top: 2px;
}

.section-head p {
  color: #a84330;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.4px;
  margin: 0 0 4px;
}

.section-head h2 {
  font-size: 17px;
  margin: 0;
}

.section-head > span {
  color: var(--admin-text-secondary);
  font-size: 11px;
}

.form-grid {
  display: grid;
  gap: 20px 24px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.span-2 {
  grid-column: span 2;
}

.span-full {
  grid-column: 1 / -1;
}

.form-grid :deep(.el-select) {
  width: 100%;
}

.spec-list {
  display: grid;
  gap: 14px;
}

.spec-row {
  align-items: stretch;
  display: grid;
  gap: 14px;
  grid-template-columns: 168px minmax(0, 1fr) 38px;
}

.spec-row > :deep(.el-input) {
  height: 42px;
}

.spec-row > :deep(.el-input .el-input__wrapper) {
  box-sizing: border-box;
  height: 42px;
  min-height: 42px;
}

.spec-values {
  align-items: center;
  border: 1px solid var(--admin-border-base);
  border-radius: 8px;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  height: 42px;
  overflow-y: auto;
  padding: 4px 10px;
}

.spec-values :deep(.el-tag) {
  --el-tag-text-color: #263238;
  background: #fff3ef;
  border-color: #f4c8bc;
  color: #263238 !important;
}

.spec-value-input {
  background: transparent;
  border: 0;
  color: var(--admin-text-primary);
  flex: 1 1 220px;
  height: 30px;
  line-height: 1.5;
  min-width: 180px;
  outline: 0;
  padding: 0 2px;
}

.spec-row > :deep(.el-button) {
  height: 42px;
}

.batch-row {
  align-items: center;
  background: var(--admin-page-bg);
  border-radius: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 14px;
  padding: 14px 16px;
}

.batch-row > strong {
  color: var(--admin-text-secondary);
  font-size: 12px;
  white-space: nowrap;
}

.batch-field {
  align-items: center;
  display: inline-flex;
  gap: 7px;
}

.batch-field > span {
  color: var(--admin-text-secondary);
  font-size: 11px;
  white-space: nowrap;
}

.batch-field :deep(.el-input-number) {
  width: 130px;
}

.sku-table {
  margin-top: 2px;
  width: 100%;
}

.sku-table :deep(.el-table__cell) {
  padding-bottom: 12px;
  padding-top: 12px;
}

.image-field {
  align-items: center;
  display: grid;
  gap: 10px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  width: 100%;
}

.image-field > img {
  aspect-ratio: 1;
  border-radius: 8px;
  height: 48px;
  object-fit: cover;
  width: 48px;
}

.gallery-field {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  width: 100%;
}

.gallery-item {
  position: relative;
}

.gallery-item img,
.sku-image-cell img {
  aspect-ratio: 1;
  border-radius: 7px;
  height: 54px;
  object-fit: cover;
  width: 54px;
}

.gallery-item button {
  align-items: center;
  background: #263238;
  border: 0;
  border-radius: 50%;
  color: #fff;
  cursor: pointer;
  display: flex;
  height: 20px;
  justify-content: center;
  position: absolute;
  right: -5px;
  top: -5px;
  width: 20px;
}

.sku-image-cell {
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sku-table :deep(.el-input-number) {
  width: 100%;
}

.sku-table :deep(.el-switch) {
  display: inline-flex;
}

.sales-grid {
  grid-template-columns: repeat(2, minmax(0, 280px));
}

@media (max-width: 1280px) {
  .form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .span-2 {
    grid-column: span 1;
  }
}
</style>
