<template>
  <AdminShell :title="pageTitle" :description="pageDescription" breadcrumb="内容管理">
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar">
          <div class="admin-query-item">
            <span>标题</span><el-input v-model="keyword" placeholder="请输入标题关键词" clearable />
          </div>
          <div class="admin-query-item">
            <span>状态</span
            ><el-select v-model="status" placeholder="全部"
              ><el-option label="全部" value="" /><el-option label="草稿" value="草稿" /><el-option
                label="已发布"
                value="已发布" /><el-option label="已下线" value="已下线"
            /></el-select>
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" @click="loadRows">查询</el-button
            ><el-button @click="resetFilters">重置</el-button>
          </div>
        </div>
      </section>
      <section class="admin-card">
        <div class="admin-card-header">
          <div class="admin-list-heading">
            <el-button type="primary" @click="openEditor()">新增{{ itemLabel }}</el-button>
            <div>
              <h2>{{ pageTitle }}</h2>
              <p>{{ contentHint }}</p>
            </div>
          </div>
          <el-button @click="loadRows">刷新</el-button>
        </div>
        <el-table :data="rows" stripe>
          <el-table-column
            prop="contentNo"
            label="内容编号"
            width="230"
            class-name="admin-code-column"
          />
          <el-table-column prop="title" label="标题" min-width="240" />
          <el-table-column v-if="kind === 'home'" prop="position" label="位置" width="110" />
          <el-table-column v-if="kind === 'home'" prop="type" label="类型" width="110" />
          <el-table-column v-if="kind === 'scene'" prop="slug" label="场景标识" width="120" />
          <el-table-column v-if="kind === 'scene'" prop="productCount" label="商品数" width="90" />
          <el-table-column v-if="kind === 'outfit'" prop="scene" label="场景" width="120" />
          <el-table-column v-if="kind === 'outfit'" prop="productCount" label="商品数" width="90" />
          <el-table-column
            v-if="kind === 'announcement'"
            prop="readCount"
            label="已读人数"
            width="100"
          />
          <el-table-column v-if="kind !== 'scene'" label="版本" width="80"
            ><template #default="{ row }">v{{ row.publishVersion ?? 1 }}</template></el-table-column
          >
          <el-table-column prop="sort" label="排序" width="80" />
          <el-table-column label="状态" width="100"
            ><template #default="{ row }"
              ><AdminStatusTag :status="row.status" :label="row.status" /></template
          ></el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="180" />
          <el-table-column label="操作" width="150" fixed="right"
            ><template #default="{ row }"
              ><el-button link type="primary" @click="openEditor(row)">编辑</el-button
              ><el-button link type="danger" @click="offline(row)">下线</el-button></template
            ></el-table-column
          >
        </el-table>
      </section>
    </div>
    <el-drawer
      v-model="editorVisible"
      :title="editingId ? `编辑${itemLabel}` : `新增${itemLabel}`"
      size="560px"
    >
      <el-form label-position="top"
        ><el-form-item label="标题"><el-input v-model="draft.title" /></el-form-item
        ><el-form-item label="副标题"><el-input v-model="draft.subtitle" /></el-form-item
        ><el-form-item label="摘要"
          ><el-input v-model="draft.summary" type="textarea" :rows="3" /></el-form-item
        ><el-form-item v-if="kind !== 'scene'" label="正文/说明"
          ><el-input v-model="draft.body" type="textarea" :rows="6" /></el-form-item
        ><el-form-item v-if="kind === 'home'" label="首页预定义位置"
          ><el-select v-model="draft.positionCode" style="width: 100%"
            ><el-option
              v-for="item in positionOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value" /></el-select></el-form-item
        ><el-form-item v-if="kind === 'scene' || kind === 'outfit'" label="所属场景"
          ><el-select v-model="draft.sceneId" filterable style="width: 100%"
            ><el-option
              v-for="item in sceneOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id" /></el-select></el-form-item
        ><el-form-item v-if="kind !== 'announcement'" label="关联商品及顺序"
          ><el-select
            v-model="draft.productIds"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            style="width: 100%"
            ><el-option
              v-for="item in productOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id" /></el-select></el-form-item
        ><el-form-item label="封面图片"
          ><div class="cover-upload">
            <el-input v-model="draft.coverUrl" placeholder="上传后自动填入本地图片地址" />
            <el-upload
              :auto-upload="false"
              :show-file-list="false"
              accept="image/jpeg,image/png,image/webp,image/gif"
              :disabled="coverUploading"
              :on-change="uploadCover"
            >
              <el-button :loading="coverUploading">上传图片</el-button>
            </el-upload>
          </div>
          <el-image
            v-if="draft.coverUrl"
            class="cover-preview"
            :src="draft.coverUrl"
            fit="cover"
          >
            <template #loading>
              <div class="cover-preview-state">图片加载中</div>
            </template>
            <template #error>
              <div class="cover-preview-state is-error">图片加载失败</div>
            </template>
          </el-image>
          </el-form-item
        ><el-form-item label="开始时间"
          ><el-date-picker
            v-model="draft.startAt"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%" /></el-form-item
        ><el-form-item label="结束时间"
          ><el-date-picker
            v-model="draft.endAt"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%" /></el-form-item
        ><el-form-item label="排序"><el-input-number v-model="draft.sort" :min="0" /></el-form-item
        ><el-form-item label="状态"
          ><el-radio-group v-model="draft.status"
            ><el-radio value="草稿">草稿</el-radio><el-radio value="已发布">已发布</el-radio
            ><el-radio value="已下线">已下线</el-radio></el-radio-group
          ></el-form-item
        ></el-form
      >
      <template #footer
        ><el-button @click="editorVisible = false">取消</el-button
        ><el-button type="primary" @click="saveEditor">保存</el-button></template
      >
    </el-drawer>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'

import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getDictionaries } from '@/api/catalog/dictionaries'
import { getAdminProducts } from '@/api/catalog/products'
import { uploadAdminFiles } from '@/api/files'
import {
  getAdminContent,
  saveAdminContent,
  updateAdminContentStatus,
} from '@/api/marketing/content'

const props = defineProps({ kind: { type: String, default: 'home' } })
const pageMap = {
  home: {
    title: '首页内容管理',
    description: '维护首页固定位置内容、标题、图片、说明、排序、状态和有效期。',
    item: '首页内容',
    hint: '首页内容使用预定义位置，不提供自由拖拽页面搭建。',
  },
  scene: {
    title: '场景专题管理',
    description: '维护场景标题、封面、说明、商品关联、排序、状态和有效期。',
    item: '场景专题',
    hint: '关联商品失效不删除关系，顾客端查询时过滤不可用商品。',
  },
  outfit: {
    title: '成套搭配管理',
    description: '维护搭配名称、封面、说明、场景、关联商品、排序、状态和有效期。',
    item: '成套搭配',
    hint: '搭配不维护独立价格或库存，修改后产生新的发布版本。',
  },
  announcement: {
    title: '公告管理',
    description: '维护公告标题、正文、排序、状态和起止时间，并查看已读统计。',
    item: '公告',
    hint: '已实际发布后结束或下线的公告进入顾客端历史公告。',
  },
}
const config = computed(() => pageMap[props.kind] ?? pageMap.home)
const pageTitle = computed(() => config.value.title)
const pageDescription = computed(() => config.value.description)
const itemLabel = computed(() => config.value.item)
const contentHint = computed(() => config.value.hint)
const contentType = computed(
  () => ({ home: 1, scene: 2, outfit: 3, announcement: 4 })[props.kind] || 1,
)
const contentPageCode = computed(
  () =>
    ({
      1: 'B-P18',
      2: 'B-P19',
      3: 'B-P20',
      4: 'B-P21',
    })[contentType.value],
)
const rows = ref([])
const sceneOptions = ref([])
const productOptions = ref([])
const coverUploading = ref(false)
const keyword = ref('')
const status = ref('')
const editorVisible = ref(false)
const editingId = ref(null)
const draft = reactive({
  id: null,
  title: '',
  subtitle: '',
  summary: '',
  body: '',
  positionCode: '',
  sceneId: null,
  productIds: [],
  coverUrl: '',
  startAt: '',
  endAt: '',
  sort: 1,
  status: '草稿',
})
const positionOptions = [
  { value: 'HERO_TITLE', label: '首页主标题' },
  { value: 'HERO_DESCRIPTION', label: '首页主说明' },
  { value: 'HERO_IMAGE', label: '首页主视觉' },
  { value: 'MANIFESTO_TITLE', label: '品牌宣言标题' },
  { value: 'SCENE_TITLE', label: '场景区标题' },
  { value: 'TAILORING_TITLE', label: '剪裁区标题' },
  { value: 'COLLECTION_TITLE', label: '商品区标题' },
]

document.title = `${pageTitle.value} · 正式男士正装运营管理`
onMounted(async () => {
  await loadOptions()
  await loadRows()
})
watch(
  () => props.kind,
  () => {
    document.title = `${pageTitle.value} · 正式男士正装运营管理`
    loadRows()
  },
)

function resetFilters() {
  keyword.value = ''
  status.value = ''
  loadRows()
}

async function loadOptions() {
  try {
    const [scenes, products] = await Promise.all([
      getDictionaries('SCENE'),
      getAdminProducts({}),
    ])
    sceneOptions.value = scenes.map((item) => ({ id: item.id, name: item.itemName }))
    productOptions.value = products.map((item) => ({
      id: item.id,
      name: item.name,
    }))
  } catch {
    sceneOptions.value = []
    productOptions.value = []
  }
}

async function loadRows() {
  try {
    const statusMap = { 草稿: 1, 已发布: 2, 已下线: 3 }
    const result = await getAdminContent({
      contentType: contentType.value,
      keyword: keyword.value || undefined,
      status: statusMap[status.value],
    })
    rows.value = result.map(normalizeRow)
  } catch (error) {
    ElMessage.error(error?.message || '内容列表加载失败')
  }
}

function openEditor(row) {
  editingId.value = row?.raw?.id ?? null
  Object.assign(
    draft,
    row
      ? {
          id: row.raw.id,
          title: row.title,
          subtitle: row.raw.subtitle || '',
          summary: row.raw.summary || '',
          body: row.raw.bodyText || '',
          positionCode: row.raw.positionCode || '',
          sceneId: row.raw.sceneId,
          productIds: row.raw.productIds || [],
          coverUrl: row.raw.coverUrl || '',
          startAt: row.raw.startAt || '',
          endAt: row.raw.endAt || '',
          sort: row.sort,
          status: row.statusText,
        }
      : {
          id: null,
          title: '',
          subtitle: '',
          summary: '',
          body: '',
          positionCode: '',
          sceneId: null,
          productIds: [],
          coverUrl: '',
          startAt: '',
          endAt: '',
          sort: rows.value.length + 1,
          status: '草稿',
        },
  )
  editorVisible.value = true
}

async function saveEditor() {
  if (!draft.title) {
    ElMessage.warning('请输入标题')
    return
  }
  const statusMap = { 草稿: 1, 已发布: 2, 已下线: 3 }
  try {
    await saveAdminContent({
      id: draft.id,
      contentType: contentType.value,
      title: draft.title,
      subtitle: draft.subtitle || null,
      summary: draft.summary || null,
      bodyText: draft.body || null,
      coverUrl: draft.coverUrl || null,
      positionCode: draft.positionCode || null,
      sceneId: draft.sceneId,
      sortNo: draft.sort,
      startAt: draft.startAt || null,
      endAt: draft.endAt || null,
      status: statusMap[draft.status],
      productIds: props.kind === 'announcement' ? [] : draft.productIds,
    })
    editorVisible.value = false
    ElMessage.success(`${itemLabel.value}已保存`)
    await loadRows()
  } catch (error) {
    ElMessage.error(error?.message || `${itemLabel.value}保存失败`)
  }
}

async function uploadCover(uploadFile) {
  if (!uploadFile.raw) {
    return
  }
  coverUploading.value = true
  try {
    const uploaded = await uploadAdminFiles(
      'content',
      [uploadFile.raw],
      contentPageCode.value,
    )
    draft.coverUrl = uploaded[0]?.url || draft.coverUrl
    ElMessage.success('图片上传成功')
  } catch (error) {
    ElMessage.error(error?.message || '图片上传失败')
  } finally {
    coverUploading.value = false
  }
}

async function offline(row) {
  try {
    await updateAdminContentStatus({ id: row.raw.id, status: 3 })
    ElMessage.success('内容已下线')
    await loadRows()
  } catch (error) {
    ElMessage.error(error?.message || '内容下线失败')
  }
}

function normalizeRow(item) {
  const statusMap = { 1: '草稿', 2: '已发布', 3: '已下线' }
  const scene = sceneOptions.value.find(
    (option) => String(option.id) === String(item.sceneId),
  )
  return {
    raw: item,
    id: item.id,
    contentNo: item.contentNo,
    title: item.title,
    summary: item.summary || '',
    body: item.bodyText || '',
    position: item.positionCode || '—',
    type: pageTitle.value,
    slug: scene?.name || '—',
    scene: scene?.name || '—',
    productCount: item.productIds?.length || 0,
    outfitCount: 0,
    sort: item.sortNo,
    status: statusMap[item.status],
    statusText: statusMap[item.status],
    publishVersion: item.publishVersion,
    readCount: item.readCount || 0,
    updatedAt: item.updatedAt || item.createdAt || '',
  }
}
</script>

<style scoped>
.cover-upload {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  width: 100%;
}

.cover-preview {
  width: 100%;
  height: 220px;
  margin-top: 12px;
  overflow: hidden;
  background: var(--admin-table-row-alt-bg);
  border: 1px solid var(--admin-border-base);
  border-radius: 6px;
}

.cover-preview-state {
  display: grid;
  width: 100%;
  height: 100%;
  color: var(--admin-text-secondary);
  background: var(--admin-table-row-alt-bg);
  font-size: 12px;
  place-items: center;
}

.cover-preview-state.is-error {
  color: var(--el-color-danger);
}
</style>
