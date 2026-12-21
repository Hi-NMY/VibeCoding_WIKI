<template>
  <div class="page-stack product-edit-page">
    <div class="page-toolbar">
      <div class="edit-context">
        <span>{{ isNew ? '新建商品' : `商品编号 ${route.params.productId}` }}</span>
        <el-tag :type="form.status === 2 ? 'success' : 'info'" effect="plain">
          {{ statusText }}
        </el-tag>
      </div>
      <div class="page-toolbar__actions">
        <el-button @click="router.push('/admin/products')">返回列表</el-button>
        <el-button type="primary" :loading="saving" @click="saveProduct">
          保存商品
        </el-button>
      </div>
    </div>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="edit-form">
      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>基础信息</h2>
          <span class="muted-text">用于商品列表与详情展示</span>
        </header>
        <div class="admin-panel__body edit-section">
          <el-form-item label="商品名称" prop="productName">
            <el-input
              v-model.trim="form.productName"
              maxlength="128"
              show-word-limit
              placeholder="请输入商品名称"
            />
          </el-form-item>
          <el-form-item label="副标题或卖点">
            <el-input
              v-model.trim="form.subtitle"
              maxlength="255"
              show-word-limit
              placeholder="请输入商品副标题"
            />
          </el-form-item>
          <div class="form-three">
            <el-form-item label="末级分类" prop="leafCategoryId">
              <el-select v-model="form.leafCategoryId" filterable placeholder="请选择末级分类">
                <el-option
                  v-for="item in leafCategories"
                  :key="item.categoryId"
                  :label="item.categoryName"
                  :value="item.categoryId"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="主风格" prop="styleId">
              <el-select v-model="form.styleId" placeholder="请选择主风格">
                <el-option
                  v-for="item in styleOptions"
                  :key="item.itemId"
                  :label="item.name"
                  :value="item.itemId"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="商品状态">
              <el-select v-model="form.status">
                <el-option label="草稿" :value="1" />
                <el-option label="上架" :value="2" />
                <el-option label="下架" :value="3" />
              </el-select>
            </el-form-item>
          </div>
          <el-form-item label="商品描述">
            <el-input
              v-model="form.descriptionText"
              type="textarea"
              :rows="4"
              maxlength="10000"
              show-word-limit
              placeholder="请输入商品描述"
            />
          </el-form-item>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>场景与材质</h2>
          <span class="muted-text">支持多个场景和材质标签</span>
        </header>
        <div class="admin-panel__body edit-section">
          <div class="form-two">
            <el-form-item label="关联场景">
              <el-select v-model="form.sceneIds" multiple placeholder="请选择场景">
                <el-option
                  v-for="item in sceneOptions"
                  :key="item.sceneId"
                  :label="item.sceneName"
                  :value="item.sceneId"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="标准材质">
              <el-select v-model="form.materialIds" multiple placeholder="请选择材质">
                <el-option
                  v-for="item in materialOptions"
                  :key="item.itemId"
                  :label="item.name"
                  :value="item.itemId"
                />
              </el-select>
            </el-form-item>
          </div>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>商品图片</h2>
          <el-upload
            :auto-upload="false"
            :show-file-list="false"
            accept="image/jpeg,image/png,image/webp"
            :on-change="uploadImage"
          >
            <el-button type="primary" plain :icon="ImagePlus" :loading="uploading">
              上传图片
            </el-button>
          </el-upload>
        </header>
        <div class="admin-panel__body">
          <div v-if="form.images.length" class="image-upload-grid">
            <article
              v-for="(image, index) in form.images"
              :key="`${image.imageUrl}-${index}`"
              class="image-card"
              :class="{ 'is-primary': index === 0 }"
            >
              <img
                v-image-state
                :src="image.imageUrl"
                alt=""
                loading="lazy"
              />
              <span>{{ index === 0 ? '主图' : `图片 ${index + 1}` }}</span>
              <div>
                <el-button
                  v-if="index !== 0"
                  link
                  type="primary"
                  @click="setMainImage(index)"
                >
                  设为主图
                </el-button>
                <el-button link type="danger" @click="removeImage(index)">移除</el-button>
              </div>
            </article>
          </div>
          <button v-else type="button" class="empty-upload" @click="triggerUpload">
            <ImagePlus :size="24" />
            <span>上传商品主图</span>
            <small>支持 JPG、PNG、WebP，单张不超过 10 MB</small>
          </button>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>规格与 SKU</h2>
          <div class="table-action-row__right">
            <el-button plain :icon="Plus" @click="addSpec">添加规格项</el-button>
            <el-button type="primary" plain :icon="WandSparkles" @click="skuDialogVisible = true">
              生成规格组合
            </el-button>
          </div>
        </header>
        <div class="admin-panel__body spec-editor">
          <div v-if="!form.specs.length" class="empty-spec">
            当前商品没有自定义规格项，可直接维护 SKU。
          </div>
          <article v-for="(spec, specIndex) in form.specs" :key="specIndex" class="spec-row">
            <el-input
              v-model.trim="spec.specName"
              class="spec-name-input"
              maxlength="32"
              placeholder="规格项名称"
            />
            <div class="spec-values">
              <el-tag
                v-for="(value, valueIndex) in spec.values"
                :key="valueIndex"
                closable
                @close="removeSpecValue(specIndex, valueIndex)"
              >
                {{ value.specValue }}
              </el-tag>
              <el-input
                v-model.trim="newSpecValues[specIndex]"
                class="spec-value-input"
                maxlength="64"
                placeholder="添加规格值"
                @keyup.enter="addSpecValue(specIndex)"
              />
              <el-button link type="primary" :icon="Plus" @click="addSpecValue(specIndex)">
                添加
              </el-button>
            </div>
            <el-button link type="danger" @click="removeSpec(specIndex)">删除规格项</el-button>
          </article>

          <div class="table-wrap">
            <el-table :data="skuRows" row-key="rowKey" empty-text="尚未配置 SKU">
              <el-table-column label="SKU 编码" min-width="190">
                <template #default="{ row }">
                  <el-input v-model.trim="row.skuCode" maxlength="64" size="small" />
                </template>
              </el-table-column>
              <el-table-column label="规格组合" min-width="170">
                <template #default="{ row }">{{ skuSpecText(row) }}</template>
              </el-table-column>
              <el-table-column label="销售价" min-width="146">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.salePrice"
                    :min="0.01"
                    :precision="2"
                    controls-position="right"
                    size="small"
                    style="width: 100%"
                  />
                </template>
              </el-table-column>
              <el-table-column label="初始库存" width="116">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.initialStock"
                    :min="0"
                    controls-position="right"
                    size="small"
                    :disabled="Boolean(row.skuId)"
                    style="width: 100%"
                  />
                </template>
              </el-table-column>
              <el-table-column label="当前可用" width="94" align="right">
                <template #default="{ row }">{{ row.availableStock ?? '-' }}</template>
              </el-table-column>
              <el-table-column label="尺寸（cm）" min-width="250">
                <template #default="{ row }">
                  <div class="dimension-inputs">
                    <el-input-number v-model="row.lengthCm" :min="1" controls-position="right" size="small" />
                    <el-input-number v-model="row.widthCm" :min="1" controls-position="right" size="small" />
                    <el-input-number v-model="row.heightCm" :min="1" controls-position="right" size="small" />
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="状态" width="92" align="center">
                <template #default="{ row }">
                  <el-switch v-model="row.status" :active-value="1" :inactive-value="2" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="82" fixed="right" align="center">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="skuRows.splice($index, 1)">
                    移除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </section>
    </el-form>

    <el-dialog v-model="skuDialogVisible" title="生成规格组合" width="560px" align-center>
      <p class="dialog-description">
        系统按当前规格项生成缺失组合。已有 SKU 的价格、库存、图片和尺寸不会被覆盖。
      </p>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        :title="`预计生成 ${generatedCombinationCount} 个缺失组合`"
      />
      <template #footer>
        <el-button @click="skuDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="generateSkus">生成组合</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ImagePlus,
  Plus,
  WandSparkles,
} from '@lucide/vue'
import { listCategories } from '@/api/catalog/categories'
import {
  listMaterials,
  listStyles,
} from '@/api/catalog/attributes'
import { listScenes } from '@/api/catalog/scenes'
import {
  getProductDetail,
  saveProduct as saveProductApi,
} from '@/api/catalog/products'
import { uploadProductImage } from '@/api/files'
import { resolveAdminImage } from '@/lib/image'

const route = useRoute()
const router = useRouter()
const formRef = ref()
const saving = ref(false)
const uploading = ref(false)
const skuDialogVisible = ref(false)
const leafCategories = ref([])
const styleOptions = ref([])
const sceneOptions = ref([])
const materialOptions = ref([])
const skuRows = ref([])
const newSpecValues = reactive({})
const isNew = computed(() => route.params.productId === 'new')
const statusText = computed(
  () => ({ 1: '草稿', 2: '上架', 3: '下架' })[form.status] || '草稿',
)

const form = reactive({
  productId: null,
  productName: '',
  subtitle: '',
  leafCategoryId: '',
  styleId: '',
  status: 1,
  descriptionText: '',
  sceneIds: [],
  materialIds: [],
  images: [],
  specs: [],
})
const rules = {
  productName: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  leafCategoryId: [{ required: true, message: '请选择末级分类', trigger: 'change' }],
  styleId: [{ required: true, message: '请选择主风格', trigger: 'change' }],
}

const generatedCombinationCount = computed(() => {
  const combinations = buildCombinations()
  const existing = new Set(skuRows.value.map(combinationKey))
  return combinations.filter((ids) => !existing.has(combinationKey({ specValueIds: ids })))
    .length
})

function flattenLeafCategories(items) {
  return items.flatMap((item) => item.children || [])
}

async function loadOptions() {
  const [categories, styles, scenes, materials] = await Promise.all([
    listCategories(),
    listStyles(),
    listScenes(),
    listMaterials(),
  ])
  leafCategories.value = flattenLeafCategories(categories)
  styleOptions.value = styles
  sceneOptions.value = scenes
  materialOptions.value = materials
}

async function loadProduct() {
  if (isNew.value) return
  const detail = await getProductDetail(route.params.productId)
  Object.assign(form, {
    productId: detail.productId,
    productName: detail.productName,
    subtitle: detail.subtitle || '',
    leafCategoryId: detail.categoryId,
    styleId: detail.styleId,
    status: detail.status,
    descriptionText: detail.descriptionText || '',
    sceneIds: (detail.scenes || []).map((item) => item.sceneId),
    materialIds: (detail.materials || []).map((item) => item.itemId),
    images: (detail.images || []).map((item) => ({
      imageUrl: resolveAdminImage(item.imageUrl),
      imageType: item.imageType,
      sortNo: item.sortNo,
    })),
    specs: (detail.specs || []).map((spec) => ({
      specId: spec.specId,
      specName: spec.specName,
      values: (spec.values || []).map((value) => ({
        specValueId: value.specValueId,
        specValue: value.specValue,
      })),
    })),
  })
  if (!form.images.length && detail.mainImageUrl) {
    form.images = [
      { imageUrl: resolveAdminImage(detail.mainImageUrl), imageType: 1, sortNo: 10 },
    ]
  }
  skuRows.value = (detail.skus || []).map((sku) => ({
    rowKey: `sku-${sku.skuId}`,
    skuId: sku.skuId,
    skuCode: sku.skuCode,
    salePrice: Number(sku.salePrice),
    initialStock: Number(sku.onHandQuantity || 0),
    availableStock: Number(sku.availableStock || 0),
    warningThreshold: Number(sku.warningThreshold || 0),
    lengthCm: Number(sku.lengthCm || 0) || null,
    widthCm: Number(sku.widthCm || 0) || null,
    heightCm: Number(sku.heightCm || 0) || null,
    status: sku.status,
    imageUrl: resolveAdminImage(sku.imageUrl),
    specValueIds: (sku.specValues || []).map((item) => item.specValueId),
  }))
}

function triggerUpload() {
  document.querySelector('.product-edit-page input[type=file]')?.click()
}

async function uploadImage(uploadFile) {
  const file = uploadFile.raw
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    ElMessage.error('仅支持 JPG、PNG、WebP 图片')
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.error('商品图片不能超过 10 MB')
    return
  }
  uploading.value = true
  try {
    const result = await uploadProductImage(file)
    form.images.push({
      imageUrl: resolveAdminImage(result.url),
      imageType: form.images.length ? 2 : 1,
      sortNo: (form.images.length + 1) * 10,
    })
    ElMessage.success('图片上传成功')
  } catch (error) {
    ElMessage.error(error?.message || '图片上传失败')
  } finally {
    uploading.value = false
  }
}

function setMainImage(index) {
  const [image] = form.images.splice(index, 1)
  form.images.unshift(image)
  form.images.forEach((item, itemIndex) => {
    item.imageType = itemIndex === 0 ? 1 : 2
    item.sortNo = (itemIndex + 1) * 10
  })
}

function removeImage(index) {
  form.images.splice(index, 1)
}

function addSpec() {
  form.specs.push({ specId: null, specName: '', values: [] })
}

function removeSpec(index) {
  form.specs.splice(index, 1)
  delete newSpecValues[index]
}

function addSpecValue(specIndex) {
  const value = String(newSpecValues[specIndex] || '').trim()
  if (!value) {
    ElMessage.warning('请输入规格值')
    return
  }
  const spec = form.specs[specIndex]
  if (spec.values.some((item) => item.specValue === value)) {
    ElMessage.warning('规格值不能重复')
    return
  }
  spec.values.push({ specValueId: null, specValue: value })
  newSpecValues[specIndex] = ''
}

function removeSpecValue(specIndex, valueIndex) {
  form.specs[specIndex].values.splice(valueIndex, 1)
}

function buildCombinations() {
  const validSpecs = form.specs.filter(
    (spec) => spec.specName.trim() && spec.values.length,
  )
  if (!validSpecs.length) return []
  return validSpecs.reduce(
    (result, spec) =>
      result.flatMap((combination) =>
        spec.values.map((value) => [...combination, value.specValueId || value.specValue]),
      ),
    [[]],
  )
}

function combinationKey(row) {
  return [...(row.specValueIds || [])].map(String).sort().join('|')
}

function generateSkus() {
  const combinations = buildCombinations()
  if (!combinations.length) {
    ElMessage.warning('请先维护规格项和规格值')
    return
  }
  const existing = new Set(skuRows.value.map(combinationKey))
  combinations.forEach((ids, index) => {
    const key = combinationKey({ specValueIds: ids })
    if (existing.has(key)) return
    skuRows.value.push({
      rowKey: `new-${Date.now()}-${index}`,
      skuId: null,
      skuCode: '',
      salePrice: null,
      initialStock: 0,
      warningThreshold: 0,
      lengthCm: null,
      widthCm: null,
      heightCm: null,
      status: 1,
      imageUrl: form.images[0]?.imageUrl || '',
      specValueIds: ids,
    })
    existing.add(key)
  })
  skuDialogVisible.value = false
  ElMessage.success('缺失规格组合已生成')
}

function skuSpecText(row) {
  const selected = new Set((row.specValueIds || []).map(String))
  const texts = []
  form.specs.forEach((spec) => {
    const value = spec.values.find((item) => selected.has(String(item.specValueId)))
    if (value) texts.push(value.specValue)
  })
  return texts.join(' / ') || '无规格'
}

function validateSkus() {
  if (!skuRows.value.length) {
    ElMessage.warning('请至少维护一个 SKU')
    return false
  }
  for (const [index, row] of skuRows.value.entries()) {
    if (!row.skuCode.trim()) {
      ElMessage.warning(`第 ${index + 1} 个 SKU 编码不能为空`)
      return false
    }
    if (!row.salePrice || Number(row.salePrice) <= 0) {
      ElMessage.warning(`SKU ${row.skuCode} 的销售价必须大于 0`)
      return false
    }
  }
  return true
}

async function saveProduct() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  if (!validateSkus()) return
  if (!form.images.length) {
    ElMessage.warning('请至少上传一张商品图片')
    return
  }
  saving.value = true
  try {
    const result = await saveProductApi({
      productId: form.productId,
      productName: form.productName,
      subtitle: form.subtitle || null,
      leafCategoryId: form.leafCategoryId,
      styleId: form.styleId,
      mainImageUrl: form.images[0]?.imageUrl || null,
      descriptionText: form.descriptionText || null,
      status: form.status,
      sceneIds: form.sceneIds,
      materialIds: form.materialIds,
      images: form.images,
      specs: form.specs
        .filter((spec) => spec.specName.trim() && spec.values.length)
        .map((spec, specIndex) => ({
          specId: spec.specId,
          specName: spec.specName,
          sortNo: (specIndex + 1) * 10,
          values: spec.values.map((value, valueIndex) => ({
            specValueId: value.specValueId,
            specValue: value.specValue,
            sortNo: (valueIndex + 1) * 10,
          })),
        })),
      skus: skuRows.value.map((row) => ({
        skuId: row.skuId,
        skuCode: row.skuCode.trim(),
        salePrice: Number(row.salePrice),
        imageUrl: row.imageUrl || form.images[0]?.imageUrl,
        lengthCm: row.lengthCm || null,
        widthCm: row.widthCm || null,
        heightCm: row.heightCm || null,
        status: row.status,
        specValueIds: row.specValueIds,
        initialStock: row.initialStock,
        warningThreshold: row.warningThreshold,
      })),
    })
    form.productId = result.productId
    ElMessage.success('商品信息已保存')
    await router.replace(`/admin/products/${result.productId}/edit`)
    await loadProduct()
  } catch (error) {
    ElMessage.error(error?.message || '商品保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    await loadOptions()
    await loadProduct()
  } catch (error) {
    ElMessage.error(error?.message || '商品编辑数据加载失败')
  }
})
</script>

<style scoped>
.edit-context {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #665a50;
  font-size: 12px;
}

.edit-form {
  display: grid;
  gap: 16px;
  width: 100%;
  min-width: 0;
}

.edit-section {
  display: grid;
  gap: 2px;
}

.form-three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.form-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.image-upload-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(140px, 1fr));
  gap: 12px;
}

.image-card {
  position: relative;
  display: grid;
  gap: 8px;
  padding: 8px;
  border: 1px solid #e2d8ce;
  border-radius: 8px;
  background: #fbf8f4;
}

.image-card.is-primary {
  border-color: #7a563d;
}

.image-card img {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 6px;
  object-fit: cover;
}

.image-card > span {
  color: #5d5147;
  font-size: 11px;
  font-weight: 600;
}

.image-card > div {
  display: flex;
  justify-content: space-between;
}

.empty-upload {
  display: grid;
  justify-items: center;
  gap: 7px;
  width: min(360px, 100%);
  min-height: 140px;
  color: #75695e;
  background: #f7f2ed;
  border: 1px dashed #cfc3b8;
  border-radius: 8px;
  cursor: pointer;
}

.empty-upload span {
  color: #4f443b;
  font-size: 13px;
  font-weight: 600;
}

.empty-upload small {
  font-size: 11px;
}

.spec-editor {
  display: grid;
  gap: 14px;
}

.empty-spec {
  padding: 14px;
  color: #75695e;
  background: #f7f2ed;
  border-radius: 7px;
  font-size: 12px;
}

.spec-row {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: start;
  padding: 12px;
  border: 1px solid #eee6de;
  border-radius: 8px;
}

.spec-values {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  align-items: center;
}

.spec-value-input {
  width: 130px;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.dimension-inputs {
  display: grid;
  grid-template-columns: repeat(3, minmax(70px, 1fr));
  gap: 6px;
}

.dimension-inputs :deep(.el-input-number) {
  width: 100%;
  min-width: 0;
}

.dialog-description {
  margin-bottom: 16px;
  color: #665a50;
  font-size: 13px;
  line-height: 1.7;
}

@media (max-width: 980px) {
  .form-three {
    grid-template-columns: 1fr 1fr;
  }

  .image-upload-grid {
    grid-template-columns: repeat(2, minmax(130px, 1fr));
  }

  .spec-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 620px) {
  .form-three,
  .form-two,
  .image-upload-grid {
    grid-template-columns: 1fr;
  }
}
</style>
