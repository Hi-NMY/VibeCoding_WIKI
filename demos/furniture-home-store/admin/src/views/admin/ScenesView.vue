<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <el-form :model="query" label-position="top" @submit.prevent="loadScenes">
          <div class="query-grid compact-query-grid">
            <el-form-item label="场景名称">
              <el-input
                v-model.trim="query.keyword"
                clearable
                placeholder="请输入场景名称"
                :prefix-icon="Search"
                @keyup.enter="loadScenes"
              />
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="query.status" clearable placeholder="全部状态">
                <el-option label="上线" :value="1" />
                <el-option label="下线" :value="2" />
              </el-select>
            </el-form-item>
            <div class="query-actions">
              <el-button type="primary" :icon="Search" :loading="loading" @click="loadScenes">
                查询
              </el-button>
              <el-button :icon="RotateCcw" @click="resetQuery">重置</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>空间场景</h2>
        <div class="table-action-row__right">
          <el-button type="primary" :icon="Plus" @click="openEditor()">新增场景</el-button>
          <el-tooltip content="刷新场景列表" placement="bottom">
            <el-button
              :icon="RefreshCw"
              circle
              aria-label="刷新场景列表"
              :loading="loading"
              @click="loadScenes"
            />
          </el-tooltip>
        </div>
      </header>
      <div class="table-wrap">
        <el-table v-loading="loading" :data="scenes" row-key="sceneId">
          <el-table-column label="场景" min-width="270">
            <template #default="{ row }">
              <div class="scene-cell">
                <span class="scene-thumb" :class="row.tone">
                  <img
                    v-if="row.coverUrl"
                    v-image-state
                    :src="row.coverUrl"
                    alt=""
                    loading="lazy"
                  />
                  <Armchair v-else :size="22" />
                </span>
                <div>
                  <strong>{{ row.sceneName }}</strong>
                  <small>{{ row.descriptionText || '尚未填写场景说明' }}</small>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="productCount" label="关联商品" width="112" align="right" />
          <el-table-column prop="sortNo" label="排序" width="88" align="center" />
          <el-table-column label="状态" width="104" align="center">
            <template #default="{ row }">
              <el-switch
                v-model="row.status"
                :active-value="1"
                :inactive-value="2"
                inline-prompt
                active-text="上"
                inactive-text="下"
                :loading="row.statusSaving"
                @change="changeStatus(row)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" min-width="172" />
          <el-table-column label="操作" width="132" fixed="right" align="center">
            <template #default="{ row }">
              <div class="inline-actions">
                <el-button link type="primary" :icon="Pencil" @click="openEditor(row)">
                  编辑
                </el-button>
                <el-button
                  link
                  type="danger"
                  :disabled="row.productCount > 0"
                  @click="removeScene(row)"
                >
                  删除
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </section>

    <el-dialog
      v-model="editor.visible"
      :title="editor.form.sceneId ? '编辑场景' : '新增场景'"
      width="520px"
      align-center
      destroy-on-close
    >
      <el-form ref="formRef" :model="editor.form" :rules="rules" label-position="top">
        <el-form-item label="场景名称" prop="sceneName">
          <el-input v-model.trim="editor.form.sceneName" maxlength="64" placeholder="例如：客厅" />
        </el-form-item>
        <el-form-item label="场景说明">
          <el-input
            v-model.trim="editor.form.descriptionText"
            type="textarea"
            :rows="3"
            maxlength="2000"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="场景封面">
          <div class="cover-uploader">
            <img
              v-if="editor.form.coverUrl"
              v-image-state
              :src="editor.form.coverUrl"
              alt="场景封面"
              loading="lazy"
            />
            <div v-else class="cover-placeholder">
              <ImagePlus :size="22" />
              <span>尚未上传封面</span>
            </div>
            <el-upload
              :auto-upload="false"
              :show-file-list="false"
              accept="image/jpeg,image/png,image/webp"
              :on-change="uploadCover"
            >
              <el-button :loading="editor.uploading" :icon="UploadCloud">
                上传封面
              </el-button>
            </el-upload>
          </div>
        </el-form-item>
        <div class="dialog-grid-two">
          <el-form-item label="排序值" prop="sortNo">
            <el-input-number
              v-model="editor.form.sortNo"
              :min="0"
              :max="9999"
              step="1"
              controls-position="right"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="状态">
            <el-radio-group v-model="editor.form.status">
              <el-radio :value="1">上线</el-radio>
              <el-radio :value="2">下线</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="editor.visible = false">取消</el-button>
        <el-button type="primary" :loading="editor.saving" @click="saveScene">
          保存场景
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import {
  Armchair,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  UploadCloud,
} from '@lucide/vue'
import { deleteScene, listScenes, saveScene as saveSceneApi } from '@/api/catalog/scenes'
import { uploadSceneImage } from '@/api/catalog/scenes'
import { resolveAdminImage } from '@/lib/image'

const loading = ref(false)
const scenes = ref([])
const formRef = ref()
const query = reactive({ keyword: '', status: '' })
const editor = reactive({
  visible: false,
  saving: false,
  uploading: false,
  form: defaultForm(),
})
const rules = {
  sceneName: [{ required: true, message: '请输入场景名称', trigger: 'blur' }],
  sortNo: [{ required: true, message: '请输入排序值', trigger: 'blur' }],
}
const tones = ['walnut', 'moss', 'amber', 'clay']

function defaultForm() {
  return {
    sceneId: null,
    sceneName: '',
    descriptionText: '',
    coverUrl: '',
    sortNo: 0,
    status: 1,
  }
}

function normalizeScene(row, index) {
  return {
    ...row,
    coverUrl: resolveAdminImage(row.coverUrl),
    tone: tones[index % tones.length],
    updatedAt: row.updatedAt || row.createdAt || '',
    statusSaving: false,
  }
}

async function loadScenes() {
  loading.value = true
  try {
    const result = await listScenes({
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
    })
    scenes.value = result.map(normalizeScene)
  } catch (error) {
    ElMessage.error(error?.message || '场景列表加载失败')
  } finally {
    loading.value = false
  }
}

function resetQuery() {
  query.keyword = ''
  query.status = ''
  loadScenes()
}

function openEditor(row = null) {
  editor.form = row
    ? {
        sceneId: row.sceneId,
        sceneName: row.sceneName,
        descriptionText: row.descriptionText || '',
        coverUrl: row.coverUrl || '',
        sortNo: row.sortNo,
        status: row.status,
      }
    : defaultForm()
  editor.visible = true
}

async function uploadCover(uploadFile) {
  const file = uploadFile.raw
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    ElMessage.error('仅支持 JPG、PNG、WebP 图片')
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.error('场景封面不能超过 10 MB')
    return
  }
  editor.uploading = true
  try {
    const result = await uploadSceneImage(file)
    editor.form.coverUrl = resolveAdminImage(result.url)
    ElMessage.success('封面上传成功')
  } catch (error) {
    ElMessage.error(error?.message || '封面上传失败')
  } finally {
    editor.uploading = false
  }
}

async function saveScene() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  editor.saving = true
  try {
    await saveSceneApi({
      ...editor.form,
      coverUrl: editor.form.coverUrl || null,
    })
    editor.visible = false
    ElMessage.success('场景已保存')
    await loadScenes()
  } catch (error) {
    ElMessage.error(error?.message || '场景保存失败')
  } finally {
    editor.saving = false
  }
}

async function changeStatus(row) {
  row.statusSaving = true
  const nextStatus = row.status
  try {
    await saveSceneApi({
      sceneId: row.sceneId,
      sceneName: row.sceneName,
      coverUrl: row.coverUrl,
      descriptionText: row.descriptionText,
      sortNo: row.sortNo,
      status: nextStatus,
    })
    ElMessage.success(nextStatus === 1 ? '场景已上线' : '场景已下线')
  } catch (error) {
    row.status = nextStatus === 1 ? 2 : 1
    ElMessage.error(error?.message || '场景状态更新失败')
  } finally {
    row.statusSaving = false
  }
}

async function removeScene(row) {
  try {
    await ElMessageBox.confirm(`确认删除场景“${row.sceneName}”吗？`, '删除场景', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
    })
    await deleteScene(row.sceneId)
    ElMessage.success('场景已删除')
    await loadScenes()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error?.message || '场景删除失败')
    }
  }
}

onMounted(loadScenes)
</script>

<style scoped>
.compact-query-grid {
  grid-template-columns: minmax(220px, 1fr) minmax(180px, 0.55fr) auto;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.scene-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.scene-thumb {
  display: inline-grid;
  place-items: center;
  flex: 0 0 58px;
  width: 58px;
  height: 42px;
  overflow: hidden;
  border-radius: 6px;
  color: #fbf8f4;
  background: #7a563d;
}

.scene-thumb.moss { background: #3f6a55; }
.scene-thumb.amber { background: #846100; }
.scene-thumb.clay { background: #9c3936; }

.scene-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scene-cell > div {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.scene-cell strong {
  color: #2d2318;
  font-size: 12px;
}

.scene-cell small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dialog-grid-two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.cover-uploader {
  display: flex;
  align-items: center;
  gap: 14px;
}

.cover-uploader > img,
.cover-placeholder {
  width: 126px;
  height: 82px;
  overflow: hidden;
  border-radius: 7px;
  object-fit: cover;
}

.cover-placeholder {
  display: grid;
  place-items: center;
  color: #75695e;
  background: #f4f0ec;
  font-size: 11px;
}

.cover-placeholder svg {
  margin-bottom: -14px;
}

@media (max-width: 720px) {
  .compact-query-grid,
  .dialog-grid-two {
    grid-template-columns: 1fr;
  }
}
</style>
