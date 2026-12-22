<template>
  <AdminShell
    :title="isNew ? '新增商品' : '编辑商品'"
    description="维护商品基础信息、分类场景、颜色图集、尺码 SKU 和结构化尺码表。"
    breadcrumb="商品与品牌"
  >
    <template #actions
      ><el-button @click="$router.push('/products')">返回列表</el-button
      ><el-button type="primary" @click="saveProduct">保存商品</el-button></template
    >
    <div class="admin-page">
      <el-form :model="form" label-position="top" class="product-form">
        <section class="admin-card">
          <div class="admin-card-header"><h2>基础信息</h2></div>
          <div class="form-grid">
            <el-form-item label="商品名称"><el-input v-model="form.name" /></el-form-item>
            <el-form-item label="副标题"><el-input v-model="form.subtitle" /></el-form-item>
            <el-form-item label="主分类"
              ><el-select v-model="form.category"
                ><el-option
                  v-for="item in categoryOptions"
                  :key="item"
                  :label="item"
                  :value="item" /></el-select
            ></el-form-item>
            <el-form-item label="商品状态"
              ><el-radio-group v-model="form.status"
                ><el-radio :value="1">草稿</el-radio><el-radio :value="2">上架</el-radio
                ><el-radio :value="3">下架</el-radio></el-radio-group
              ></el-form-item
            >
            <el-form-item label="版型"
              ><el-select v-model="form.fit"
                ><el-option
                  v-for="item in fitOptions"
                  :key="item"
                  :label="item"
                  :value="item" /></el-select
            ></el-form-item>
            <el-form-item label="面料类别"
              ><el-select v-model="form.fabric"
                ><el-option
                  v-for="item in fabricOptions"
                  :key="item"
                  :label="item"
                  :value="item" /></el-select
            ></el-form-item>
            <el-form-item label="场景" class="is-full"
              ><el-select v-model="form.scenes" multiple
                ><el-option
                  v-for="item in sceneOptions"
                  :key="item"
                  :label="item"
                  :value="item" /></el-select
            ></el-form-item>
            <el-form-item label="商品说明" class="is-full"
              ><el-input v-model="form.description" type="textarea" :rows="4"
            /></el-form-item>
            <el-form-item label="洗护说明" class="is-full"
              ><el-input v-model="form.care" type="textarea" :rows="3"
            /></el-form-item>
          </div>
        </section>

        <section class="admin-card">
          <div class="admin-card-header">
            <div class="admin-list-heading">
              <el-button type="primary" @click="openColorEditor()">新增颜色</el-button>
              <div>
                <h2>颜色与图集</h2>
                <p>每个颜色维护独立名称、颜色类别、色值和图片集。</p>
              </div>
            </div>
          </div>
          <div class="color-list">
            <article v-for="(color, index) in form.colors" :key="color.name">
              <span :style="{ background: color.value }"></span>
              <div>
                <strong>{{ color.name }}</strong><small
                  >{{ color.category }} · {{ color.imageUrls.length }} 张图片</small
                >
              </div>
              <el-button link type="primary" @click="openColorEditor(color, index)">编辑</el-button>
            </article>
          </div>
        </section>

        <section class="admin-card">
          <div class="admin-card-header">
            <div class="admin-list-heading">
              <el-button type="primary" @click="openSkuEditor()">新增组合</el-button>
              <div>
                <h2>尺码与 SKU 矩阵</h2>
                <p>有效颜色与尺码组合形成 SKU，价格和库存独立维护。</p>
              </div>
            </div>
          </div>
          <el-table :data="form.skus" size="small" class="sku-table">
            <el-table-column
              prop="skuCode"
              label="SKU 编码"
              min-width="220"
              class-name="admin-code-column"
            />
            <el-table-column prop="color" label="颜色" width="120" />
            <el-table-column prop="size" label="尺码" width="90" />
            <el-table-column label="售价" width="170"
              ><template #default="{ row }"
                ><el-input-number
                  v-model="row.price"
                  :min="0.01"
                  :precision="2"
                  :controls="false" /></template
            ></el-table-column>
            <el-table-column label="库存" width="150"
              ><template #default="{ row }"
                ><el-input-number v-model="row.stock" :min="0" :controls="false" /></template
            ></el-table-column>
            <el-table-column label="状态" width="150"
              ><template #default="{ row }"
                ><div class="sku-status">
                  <el-switch v-model="row.enabled" />
                  <span>{{ row.enabled ? '有效' : '停用' }}</span>
                </div></template
            ></el-table-column>
            <el-table-column label="操作" width="100"
              ><template #default="{ $index }"
                ><el-button link type="primary" @click="openSkuEditor(form.skus[$index], $index)"
                  >编辑</el-button
                ></template
              ></el-table-column
            >
          </el-table>
        </section>

        <section class="admin-card">
          <div class="admin-card-header">
            <div>
              <h2>结构化尺码表</h2>
              <p>维护测量项、每个尺码测量值和身高体重建议。</p>
            </div>
            <el-button @click="sizeDialog = true">编辑尺码表</el-button>
          </div>
          <el-table :data="form.sizeTable" size="small"
            ><el-table-column prop="size" label="尺码" width="100" /><el-table-column
              prop="chest"
              label="胸围" /><el-table-column prop="waist" label="腰围" /><el-table-column
              prop="shoulder"
              label="肩宽" /><el-table-column prop="length" label="衣长" /><el-table-column
              prop="height"
              label="建议身高" /><el-table-column prop="weight" label="建议体重"
          /></el-table>
        </section>
      </el-form>
    </div>
    <el-dialog v-model="sizeDialog" title="编辑结构化尺码表" width="680px"
      ><el-table :data="form.sizeTable" size="small"
        ><el-table-column prop="size" label="尺码" width="90" /><el-table-column label="胸围"
          ><template #default="{ row }"><el-input v-model="row.chest" /></template></el-table-column
        ><el-table-column label="腰围"
          ><template #default="{ row }"><el-input v-model="row.waist" /></template></el-table-column
        ><el-table-column label="肩宽"
          ><template #default="{ row }"
            ><el-input v-model="row.shoulder" /></template></el-table-column
        ><el-table-column label="衣长"
          ><template #default="{ row }"
            ><el-input v-model="row.length" /></template></el-table-column></el-table
      ><template #footer
        ><el-button @click="sizeDialog = false">取消</el-button
        ><el-button type="primary" @click="saveSizeTable">保存</el-button></template
      ></el-dialog
    >
    <el-dialog
      v-model="colorDialog"
      :title="colorEditingIndex >= 0 ? '编辑颜色与图集' : '新增颜色与图集'"
      width="560px"
    >
      <el-form :model="colorDraft" label-position="top">
        <div class="dialog-grid">
          <el-form-item label="颜色名称">
            <el-input v-model="colorDraft.name" placeholder="例如：深海蓝" maxlength="20" />
          </el-form-item>
          <el-form-item label="颜色类别">
            <el-input v-model="colorDraft.category" placeholder="例如：蓝色" maxlength="20" />
          </el-form-item>
          <el-form-item label="展示色值">
            <el-color-picker v-model="colorDraft.value" />
          </el-form-item>
          <el-form-item label="商品图片" class="is-full">
            <div class="image-upload-row">
              <el-upload
                :auto-upload="false"
                :show-file-list="false"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                :disabled="imageUploading"
                :on-change="uploadColorImages"
              >
                <el-button :loading="imageUploading">上传图片</el-button>
              </el-upload>
              <small>支持 JPG、PNG、WebP、GIF，单次最多 9 张</small>
            </div>
            <div v-if="colorDraft.imageUrls.length" class="image-preview-grid">
              <div
                v-for="url in colorDraft.imageUrls"
                :key="url"
                class="image-preview-item"
              >
                <el-image :src="url" fit="cover" class="image-preview">
                  <template #loading>
                    <div class="image-preview-state">图片加载中</div>
                  </template>
                  <template #error>
                    <div class="image-preview-state is-error">图片加载失败</div>
                  </template>
                </el-image>
                <el-button link type="danger" @click="removeColorImage(url)">
                  移除
                </el-button>
              </div>
            </div>
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="colorDialog = false">取消</el-button>
        <el-button type="primary" @click="saveColor">保存颜色</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="skuDialog"
      :title="skuEditingIndex >= 0 ? '编辑 SKU 组合' : '新增 SKU 组合'"
      width="560px"
    >
      <el-form :model="skuDraft" label-position="top">
        <el-form-item label="SKU 编码">
          <el-input v-model="skuDraft.skuCode" placeholder="例如：SUIT-NAVY-54" maxlength="40" />
        </el-form-item>
        <div class="dialog-grid">
          <el-form-item label="颜色">
            <el-select v-model="skuDraft.color" placeholder="请选择颜色">
              <el-option
                v-for="color in form.colors"
                :key="color.name"
                :label="color.name"
                :value="color.name"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="尺码">
            <el-select v-model="skuDraft.size" placeholder="请选择尺码">
              <el-option v-for="size in ['46', '48', '50', '52', '54']" :key="size" :label="size" :value="size" />
            </el-select>
          </el-form-item>
          <el-form-item label="售价">
            <el-input-number v-model="skuDraft.price" :min="0.01" :precision="2" />
          </el-form-item>
          <el-form-item label="库存">
            <el-input-number v-model="skuDraft.stock" :min="0" />
          </el-form-item>
        </div>
        <el-form-item label="SKU 状态">
          <div class="sku-status">
            <el-switch v-model="skuDraft.enabled" />
            <span>{{ skuDraft.enabled ? '有效' : '停用' }}</span>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="skuDialog = false">取消</el-button>
        <el-button type="primary" @click="saveSku">保存组合</el-button>
      </template>
    </el-dialog>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminShell from '@/components/admin/AdminShell.vue'
import { getDictionaries } from '@/api/catalog/dictionaries'
import {
  getAdminProductDetail,
  saveAdminProduct,
} from '@/api/catalog/products'
import { uploadAdminFiles } from '@/api/files'

const route = useRoute()
const router = useRouter()
const isNew = computed(() => route.path === '/products/new')
const sizeDialog = ref(false)
const colorDialog = ref(false)
const imageUploading = ref(false)
const colorEditingIndex = ref(-1)
const skuDialog = ref(false)
const skuEditingIndex = ref(-1)
const colorDraft = reactive({
  name: '',
  category: '',
  value: '#102b52',
  imageUrls: [],
})
const skuDraft = reactive({
  id: null,
  skuCode: '',
  color: '',
  size: '',
  price: 2880,
  stock: 0,
  lowStockThreshold: 5,
  enabled: true,
})
const categoryDict = ref([])
const fitDict = ref([])
const fabricDict = ref([])
const sceneDict = ref([])
const colorDict = ref([])
const categoryOptions = computed(() => categoryDict.value.map((item) => item.itemName))
const fitOptions = computed(() => fitDict.value.map((item) => item.itemName))
const fabricOptions = computed(() => fabricDict.value.map((item) => item.itemName))
const sceneOptions = computed(() => sceneDict.value.map((item) => item.itemName))
const originalSizes = ref([])
const productId = ref(null)
const form = reactive({
  name: '',
  subtitle: '',
  category: '',
  status: 1,
  fit: '',
  fabric: '',
  fabricComposition: '',
  scenes: [],
  description: '',
  care: '',
  colors: [],
  skus: [],
  sizeTable: [],
})

document.title = `${isNew.value ? '新增商品' : '编辑商品'} · 正式男士正装运营管理`

async function saveProduct() {
  if (!form.name || !form.scenes.length) {
    ElMessage.warning('请填写商品名称并选择场景')
    return
  }
  const category = categoryDict.value.find((item) => item.itemName === form.category)
  const fit = fitDict.value.find((item) => item.itemName === form.fit)
  const fabric = fabricDict.value.find((item) => item.itemName === form.fabric)
  if (!category || !fit || !fabric) {
    ElMessage.warning('请选择完整分类、版型和面料')
    return
  }
  const sizeNames = [
    ...new Set([
      ...form.skus.map((sku) => sku.size),
      ...form.sizeTable.map((row) => row.size),
    ].filter(Boolean)),
  ]
  const sizes = sizeNames.map((name, index) => {
    const existing = originalSizes.value.find((size) => size.name === name)
    return {
      id: existing?.id || null,
      name,
      heightMin: existing?.heightMin ?? null,
      heightMax: existing?.heightMax ?? null,
      weightMin: existing?.weightMin ?? null,
      weightMax: existing?.weightMax ?? null,
      suggestedFitId: fit.id,
      sortNo: index + 1,
      status: 1,
    }
  })
  const measureDefinitions = [
    { key: 'chest', name: '胸围' },
    { key: 'waist', name: '腰围' },
    { key: 'shoulder', name: '肩宽' },
    { key: 'length', name: '衣长' },
  ]
  const payload = {
    id: productId.value,
    name: form.name,
    subtitle: form.subtitle,
    categoryId: category.id,
    fitId: fit.id,
    fabricCategoryId: fabric.id,
    fabricComposition: form.fabricComposition || form.fabric,
    careInstruction: form.care,
    description: form.description,
    status: form.status,
    sortNo: 0,
    sceneIds: form.scenes
      .map((name) => sceneDict.value.find((item) => item.itemName === name)?.id)
      .filter(Boolean),
    colors: form.colors.map((color, index) => ({
      id: color.id || null,
      name: color.name,
      categoryId: colorDict.value.find((item) => item.itemName === color.category)?.id,
      value: color.value,
      sortNo: index + 1,
      status: 1,
      imageUrls: color.imageUrls,
    })),
    sizes,
    skus: form.skus.map((sku) => ({
      id: sku.id || null,
      colorName: sku.color,
      sizeName: sku.size,
      skuCode: sku.skuCode,
      salePrice: sku.price,
      stockQuantity: sku.stock,
      lowStockThreshold: sku.lowStockThreshold ?? 5,
      status: sku.enabled ? 1 : 2,
    })),
    measureItems: measureDefinitions
      .map((definition, index) => ({
        name: definition.name,
        unit: 'cm',
        sortNo: index + 1,
        values: form.sizeTable
          .filter((row) => row[definition.key])
          .map((row) => ({ sizeName: row.size, value: String(row[definition.key]) })),
      }))
      .filter((item) => item.values.length),
  }
  await saveAdminProduct(payload)
  ElMessage.success('商品已保存')
  await router.push('/products')
}

function saveSizeTable() {
  sizeDialog.value = false
  ElMessage.success('尺码表已保存')
}

function openColorEditor(color = null, index = -1) {
  colorEditingIndex.value = index
  Object.assign(colorDraft, {
    name: color?.name ?? '',
    category: color?.category ?? '',
    value: color?.value ?? '#102b52',
    imageUrls: [...(color?.imageUrls || [])],
  })
  colorDialog.value = true
}

function saveColor() {
  if (!colorDraft.name.trim() || !colorDraft.category.trim()) {
    ElMessage.warning('请填写颜色名称和颜色类别')
    return
  }
  const payload = {
    name: colorDraft.name.trim(),
    category: colorDraft.category.trim(),
    value: colorDraft.value || '#102b52',
    imageUrls: [...colorDraft.imageUrls],
  }
  if (colorEditingIndex.value >= 0) {
    Object.assign(form.colors[colorEditingIndex.value], payload)
  } else {
    form.colors.push(payload)
  }
  colorDialog.value = false
  ElMessage.success(colorEditingIndex.value >= 0 ? '颜色已更新' : '颜色已新增')
}

async function uploadColorImages(uploadFile) {
  if (!uploadFile.raw) {
    return
  }
  imageUploading.value = true
  try {
    if (colorDraft.imageUrls.length >= 9) {
      ElMessage.warning('每个颜色最多上传 9 张图片')
      return
    }
    const uploaded = await uploadAdminFiles('product', [uploadFile.raw], 'B-P7')
    colorDraft.imageUrls.push(...uploaded.map((item) => item.url))
    ElMessage.success('商品图片上传成功')
  } catch (error) {
    ElMessage.error(error?.message || '商品图片上传失败')
  } finally {
    imageUploading.value = false
  }
}

function removeColorImage(url) {
  colorDraft.imageUrls = colorDraft.imageUrls.filter((item) => item !== url)
}

function openSkuEditor(sku = null, index = -1) {
  skuEditingIndex.value = index
  Object.assign(skuDraft, {
    skuCode: sku?.skuCode ?? '',
    id: sku?.id ?? null,
    color: sku?.color ?? form.colors[0]?.name ?? '',
    size: sku?.size ?? '',
    price: sku?.price ?? 2880,
    stock: sku?.stock ?? 0,
    lowStockThreshold: sku?.lowStockThreshold ?? 5,
    enabled: sku?.enabled ?? true,
  })
  skuDialog.value = true
}

function saveSku() {
  if (!skuDraft.skuCode.trim() || !skuDraft.color || !skuDraft.size) {
    ElMessage.warning('请完整填写 SKU 编码、颜色和尺码')
    return
  }
  const duplicate = form.skus.some(
    (item, index) =>
      item.skuCode === skuDraft.skuCode.trim() && index !== skuEditingIndex.value,
  )
  if (duplicate) {
    ElMessage.warning('SKU 编码已存在')
    return
  }
  const payload = {
    skuCode: skuDraft.skuCode.trim(),
    id: skuDraft.id,
    color: skuDraft.color,
    size: skuDraft.size,
    price: skuDraft.price,
    stock: skuDraft.stock,
    enabled: skuDraft.enabled,
    lowStockThreshold: skuDraft.lowStockThreshold,
  }
  if (skuEditingIndex.value >= 0) {
    Object.assign(form.skus[skuEditingIndex.value], payload)
  } else {
    form.skus.push(payload)
  }
  skuDialog.value = false
  ElMessage.success(skuEditingIndex.value >= 0 ? 'SKU 组合已更新' : 'SKU 组合已新增')
}

async function loadDictionaries() {
  const [categories, fits, fabrics, scenes, colors] = await Promise.all([
    getDictionaries('CATEGORY'),
    getDictionaries('FIT'),
    getDictionaries('FABRIC'),
    getDictionaries('SCENE'),
    getDictionaries('COLOR_CATEGORY'),
  ])
  categoryDict.value = categories
  fitDict.value = fits
  fabricDict.value = fabrics
  sceneDict.value = scenes
  colorDict.value = colors
}

async function loadProduct() {
  await loadDictionaries()
  if (isNew.value) {
    form.category = categoryOptions.value[0] || ''
    form.fit = fitOptions.value[0] || ''
    form.fabric = fabricOptions.value[0] || ''
    return
  }
  const detail = await getAdminProductDetail(route.params.productId)
  productId.value = detail.id
  form.name = detail.name
  form.subtitle = detail.subtitle || ''
  form.category = detail.categoryName
  form.status = detail.status
  form.fit = detail.fitName
  form.fabric = detail.fabricName
  form.fabricComposition = detail.fabricComposition
  form.scenes = detail.scenes.map((scene) => scene.name)
  form.description = detail.description || ''
  form.care = detail.careInstruction || ''
  form.colors = detail.colors.map((color) => ({
    id: color.id,
    name: color.name,
    category: colorDict.value.find((item) => String(item.id) === String(color.categoryId))?.itemName || '',
    value: color.value,
    imageUrls: color.images,
  }))
  originalSizes.value = detail.sizes
  form.skus = detail.skus.map((sku) => ({
    id: sku.id,
    skuCode: sku.skuCode,
    color: sku.colorName,
    size: sku.sizeName,
    price: Number(sku.salePrice),
    stock: sku.stockQuantity,
    lowStockThreshold: sku.lowStockThreshold,
    enabled: sku.status === 1,
  }))
  const keyMap = { 胸围: 'chest', 腰围: 'waist', 肩宽: 'shoulder', 衣长: 'length' }
  form.sizeTable = detail.sizes.map((size) => {
    const row = { size: size.name }
    detail.measureItems.forEach((item) => {
      row[keyMap[item.name] || item.name] =
        item.values.find((value) => value.sizeName === size.name)?.value || ''
    })
    return row
  })
}

onMounted(loadProduct)
</script>

<style scoped>
.product-form {
  display: grid;
  gap: 16px;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 18px;
}
.form-grid .is-full {
  grid-column: 1 / -1;
}
.color-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.color-list article {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--admin-border-base);
  border-radius: 6px;
}
.color-list article > span {
  width: 28px;
  height: 28px;
  border: 1px solid var(--admin-border-base);
  border-radius: 50%;
}
.color-list article > div {
  flex: 1;
}
.color-list strong,
.color-list small {
  display: block;
}
.color-list small {
  margin-top: 4px;
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.dialog-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 18px;
}

.dialog-grid :deep(.el-input-number) {
  width: 100%;
}

.image-upload-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
}

.image-upload-row small {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.image-preview-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
  margin-top: 12px;
}

.image-preview-item {
  display: grid;
  gap: 4px;
  justify-items: end;
}

.image-preview {
  width: 100%;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--admin-table-row-alt-bg);
  border: 1px solid var(--admin-border-base);
  border-radius: 4px;
}

.image-preview-state {
  display: grid;
  width: 100%;
  height: 100%;
  color: var(--admin-text-secondary);
  background: var(--admin-table-row-alt-bg);
  font-size: 12px;
  place-items: center;
}

.image-preview-state.is-error {
  color: var(--el-color-danger);
}

.sku-table :deep(.el-input-number) {
  width: 100%;
}

.sku-table :deep(.el-table__cell) {
  vertical-align: middle;
}

.sku-status {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 86px;
  white-space: nowrap;
}

.sku-status span {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

@media (max-width: 720px) {
  .form-grid,
  .color-list,
  .dialog-grid {
    grid-template-columns: 1fr;
  }
}
</style>
