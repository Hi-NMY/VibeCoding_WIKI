<template>
  <AdminShell
    title="优惠券管理"
    description="维护满减券模板、发放方式、适用范围、有效期和用户券记录。"
    breadcrumb="用户与营销"
  >
    <div class="admin-page">
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="优惠券模板" name="template">
          <section class="admin-card">
            <div class="admin-table-toolbar">
              <div>
                <el-button type="primary" @click="openEditor()">新增优惠券</el-button>
                <span class="admin-muted">共 {{ rows.length }} 个优惠券模板</span>
              </div>
            </div>
            <el-table :data="rows" stripe
              ><el-table-column
                prop="templateNo"
                label="模板编号"
                width="230"
                class-name="admin-code-column" /><el-table-column
                prop="name"
                label="券名称"
                min-width="180"
              /><el-table-column prop="issueType" label="发放方式" width="100" /><el-table-column
                prop="scope"
                label="适用范围"
                min-width="150"
              /><el-table-column label="优惠" width="130"
                ><template #default="{ row }"
                  >满 {{ row.threshold }} 减 {{ row.discount }}</template
                ></el-table-column
              ><el-table-column label="领取进度" width="140"
                ><template #default="{ row }"
                  >{{ row.claimed }} / {{ row.total }}</template
                ></el-table-column
              ><el-table-column
                prop="validEnd"
                label="有效期结束"
                min-width="180"
              /><el-table-column label="状态" width="90"
                ><template #default="{ row }"
                  ><AdminStatusTag
                    :status="row.status"
                    :label="row.status" /></template></el-table-column
              ><el-table-column label="操作" width="190" fixed="right"
                ><template #default="{ row }"
                  ><el-button link type="primary" @click="openEditor(row)">编辑</el-button
                  ><el-button
                    v-if="row.issueTypeRaw === 3"
                    link
                    type="primary"
                    @click="openIssue(row)"
                    >定向发放</el-button
                  ><el-button
                    link
                    type="danger"
                    @click="toggleStatus(row, row.statusRaw === 2 ? 1 : 2)"
                    >{{ row.statusRaw === 2 ? '停用' : '启用' }}</el-button
                  ></template
                ></el-table-column
              ></el-table
            >
          </section>
        </el-tab-pane>
        <el-tab-pane label="用户优惠券" name="user">
          <section class="admin-card">
            <div class="admin-query-bar user-coupon-query">
              <div class="admin-query-item">
                <span>顾客或券号</span>
                <el-input
                  v-model="userQuery.keyword"
                  placeholder="请输入顾客、手机号、券号或券名称"
                  clearable
                />
              </div>
              <div class="admin-query-item">
                <span>状态</span>
                <el-select v-model="userQuery.status" placeholder="全部">
                  <el-option label="全部" value="" />
                  <el-option label="未使用" :value="1" />
                  <el-option label="已冻结" :value="2" />
                  <el-option label="已使用" :value="3" />
                  <el-option label="已过期" :value="4" />
                </el-select>
              </div>
              <div class="admin-query-actions">
                <el-button type="primary" @click="loadUserCoupons">查询</el-button>
                <el-button @click="resetUserQuery">重置</el-button>
              </div>
            </div>
            <el-table :data="userCoupons" stripe
              ><el-table-column
                prop="couponNo"
                label="用户券编号"
                width="240"
                class-name="admin-code-column" /><el-table-column
                prop="customer"
                label="顾客"
                width="120" /><el-table-column
                prop="name"
                label="券名称"
                min-width="180" /><el-table-column
                prop="source"
                label="来源"
                width="100" /><el-table-column
                prop="status"
                label="状态"
                width="100" /><el-table-column prop="validEnd" label="有效期结束" min-width="180"
            /></el-table>
            <div class="admin-pagination">
              <el-pagination
                v-model:current-page="userPageNum"
                :page-size="userPageSize"
                :total="userTotal"
                layout="total, prev, pager, next"
                @current-change="loadUserCoupons"
              />
            </div>
          </section>
        </el-tab-pane>
      </el-tabs>
    </div>
    <el-drawer
      v-model="editorVisible"
      :title="editingId ? '编辑优惠券模板' : '新增优惠券模板'"
      size="520px"
    >
      <el-form label-position="top"
        ><el-form-item label="券名称"><el-input v-model="draft.name" /></el-form-item
        ><el-form-item label="发放方式"
          ><el-select v-model="draft.issueType"
            ><el-option label="公开领取" :value="1" /><el-option
              label="新人发放"
              :value="2" /><el-option
              label="定向发放"
              :value="3" /></el-select></el-form-item
        ><el-form-item label="适用范围"
          ><el-radio-group v-model="draft.scopeType"
            ><el-radio :value="1">全场</el-radio><el-radio :value="2">分类</el-radio
            ><el-radio :value="3">场景</el-radio></el-radio-group
          ></el-form-item
        ><el-form-item v-if="draft.scopeType === 2" label="指定分类"
          ><el-select v-model="draft.categoryId" filterable style="width: 100%"
            ><el-option
              v-for="item in categoryOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id" /></el-select></el-form-item
        ><el-form-item v-if="draft.scopeType === 3" label="指定场景"
          ><el-select v-model="draft.sceneId" filterable style="width: 100%"
            ><el-option
              v-for="item in sceneOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id" /></el-select></el-form-item
        ><el-form-item label="使用门槛"
          ><el-input-number
            v-model="draft.threshold"
            :min="0"
            :precision="2"
            style="width: 100%" /></el-form-item
        ><el-form-item label="抵扣金额"
          ><el-input-number
            v-model="draft.discount"
            :min="0.01"
            :precision="2"
            style="width: 100%" /></el-form-item
        ><el-form-item label="发放总量"
          ><el-input-number v-model="draft.total" :min="1" style="width: 100%" /></el-form-item
        ><el-form-item label="每人限领"
          ><el-input-number v-model="draft.limit" :min="1" style="width: 100%" /></el-form-item
        ><el-form-item label="有效期开始"
          ><el-date-picker
            v-model="draft.validStart"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%" /></el-form-item
        ><el-form-item label="有效期结束"
          ><el-date-picker
            v-model="draft.validEnd"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%" /></el-form-item
      ></el-form>
      <template #footer
        ><el-button @click="editorVisible = false">取消</el-button
        ><el-button type="primary" @click="saveEditor">保存</el-button></template
      >
    </el-drawer>
    <el-dialog v-model="issueDialog" title="定向发放优惠券" width="520px"
      ><el-form label-position="top"
        ><el-form-item label="选择顾客"
          ><el-select
            v-model="selectedCustomerIds"
            multiple
            filterable
            placeholder="请选择顾客"
            style="width: 100%"
            ><el-option
              v-for="customer in customerRows"
              :key="customer.id"
              :label="`${customer.nickname} ${customer.phone}`"
              :value="customer.id" /></el-select></el-form-item></el-form
      ><div v-if="issueResults.length" class="issue-results">
        <p v-for="item in issueResults" :key="item">{{ item }}</p>
      </div>
      ><template #footer
        ><el-button @click="issueDialog = false">取消</el-button
        ><el-button type="primary" @click="confirmIssue">确认发放</el-button></template
      ></el-dialog
    >
  </AdminShell>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getCustomers } from '@/api/customer/customers'
import { getDictionaries } from '@/api/catalog/dictionaries'
import {
  getCouponTemplates,
  getUserCoupons,
  issueTargetedCoupons,
  saveCouponTemplate,
  updateCouponTemplateStatus,
} from '@/api/marketing/coupons'

const activeTab = ref('template')
const rows = ref([])
const userCoupons = ref([])
const userPageNum = ref(1)
const userPageSize = 10
const userTotal = ref(0)
const userQuery = reactive({ keyword: '', status: '' })
const customerRows = ref([])
const categoryOptions = ref([])
const sceneOptions = ref([])
const editorVisible = ref(false)
const issueDialog = ref(false)
const editingId = ref(null)
const selectedTemplateId = ref(null)
const selectedCustomerIds = ref([])
const issueResults = ref([])
const draft = reactive({
  id: null,
  name: '',
  issueType: 1,
  scopeType: 1,
  categoryId: null,
  sceneId: null,
  threshold: 0,
  discount: 0,
  total: 100,
  limit: 1,
  validStart: '',
  validEnd: '',
  status: 1,
})
document.title = '优惠券管理 · 正式男士正装运营管理'
onMounted(loadData)

async function loadData() {
  try {
    const [templates, customers, categories, scenes] = await Promise.all([
      getCouponTemplates(),
      getCustomers({ pageNum: 1, pageSize: 200 }),
      getDictionaries('CATEGORY'),
      getDictionaries('SCENE'),
    ])
    rows.value = templates.map(normalizeTemplate)
    customerRows.value = customers.content || customers
    categoryOptions.value = categories.map((item) => ({
      id: item.id,
      name: item.itemName,
    }))
    sceneOptions.value = scenes.map((item) => ({ id: item.id, name: item.itemName }))
  } catch {
    ElMessage.error('优惠券数据加载失败')
  }
}

async function loadUserCoupons() {
  try {
    const result = await getUserCoupons({
      keyword: userQuery.keyword || undefined,
      status: userQuery.status || undefined,
      pageNum: userPageNum.value,
      pageSize: userPageSize,
    })
    userCoupons.value = result.content.map(normalizeUserCoupon)
    userTotal.value = Number(result.totalSize || 0)
  } catch (error) {
    ElMessage.error(error?.message || '用户优惠券加载失败')
  }
}

function resetUserQuery() {
  userQuery.keyword = ''
  userQuery.status = ''
  userPageNum.value = 1
  loadUserCoupons()
}

function handleTabChange(name) {
  if (name === 'user') {
    loadUserCoupons()
  }
}

function openEditor(row) {
  editingId.value = row?.raw?.id ?? null
  Object.assign(
    draft,
    row
      ? {
          id: row.raw.id,
          name: row.name,
          issueType: row.issueTypeRaw,
          scopeType: row.scopeTypeRaw,
          categoryId: row.raw.categoryId,
          sceneId: row.raw.sceneId,
          threshold: Number(row.threshold),
          discount: Number(row.discount),
          total: row.total,
          limit: row.raw.perUserLimit,
          validStart: row.raw.validStart,
          validEnd: row.raw.validEnd,
          status: row.raw.status,
        }
      : {
          id: null,
          name: '',
          issueType: 1,
          scopeType: 1,
          categoryId: null,
          sceneId: null,
          threshold: 0,
          discount: 0,
          total: 100,
          limit: 1,
          validStart: '',
          validEnd: '',
          status: 1,
        },
  )
  editorVisible.value = true
}
async function saveEditor() {
  if (!draft.name) {
    ElMessage.warning('请输入券名称')
    return
  }
  if (!draft.validStart || !draft.validEnd) {
    ElMessage.warning('请选择完整有效期')
    return
  }
  try {
    await saveCouponTemplate({
      id: draft.id,
      templateName: draft.name,
      issueType: draft.issueType,
      scopeType: draft.scopeType,
      categoryId: draft.scopeType === 2 ? draft.categoryId : null,
      sceneId: draft.scopeType === 3 ? draft.sceneId : null,
      thresholdAmount: Number(draft.threshold).toFixed(2),
      discountAmount: Number(draft.discount).toFixed(2),
      validStart: draft.validStart,
      validEnd: draft.validEnd,
      totalQuantity: draft.total,
      perUserLimit: draft.limit,
      status: draft.status,
    })
    editorVisible.value = false
    ElMessage.success('优惠券模板已保存')
    await loadData()
  } catch (error) {
    ElMessage.error(error?.message || '优惠券模板保存失败')
  }
}

async function toggleStatus(row, status) {
  try {
    await updateCouponTemplateStatus({ id: row.raw.id, status })
    ElMessage.success(status === 2 ? '优惠券已启用' : '优惠券已停用')
    await loadData()
  } catch (error) {
    ElMessage.error(error?.message || '状态更新失败')
  }
}

function openIssue(row) {
  selectedTemplateId.value = row.raw.id
  selectedCustomerIds.value = []
  issueResults.value = []
  issueDialog.value = true
}

async function confirmIssue() {
  if (!selectedCustomerIds.value.length) {
    ElMessage.warning('请选择至少一位顾客')
    return
  }
  try {
    issueResults.value = await issueTargetedCoupons({
      templateId: selectedTemplateId.value,
      customerIds: selectedCustomerIds.value,
    })
    await loadData()
  } catch (error) {
    ElMessage.error(error?.message || '定向发放失败')
  }
}

function normalizeTemplate(item) {
  const issueMap = { 1: '公开领取', 2: '新人发放', 3: '定向发放' }
  const scopeMap = { 1: '全场通用', 2: '指定分类', 3: '指定场景' }
  const statusMap = { 1: '停用', 2: '启用', 3: '已结束' }
  return {
    raw: item,
    id: item.id,
    templateNo: item.templateNo,
    name: item.templateName,
    issueType: issueMap[item.issueType],
    issueTypeRaw: item.issueType,
    scopeTypeRaw: item.scopeType,
    scope: scopeMap[item.scopeType],
    threshold: Number(item.thresholdAmount).toFixed(2),
    discount: Number(item.discountAmount).toFixed(2),
    claimed: item.claimedQuantity,
    total: item.totalQuantity,
    validEnd: item.validEnd,
    status: statusMap[item.status],
    statusRaw: item.status,
  }
}

function normalizeUserCoupon(item) {
  const sourceMap = { 1: '公开领取', 2: '新人发放', 3: '定向发放' }
  const statusMap = { 1: '未使用', 2: '已冻结', 3: '已使用', 4: '已过期' }
  return {
    ...item,
    customer: `${item.customerName || ''} ${item.customerPhone || ''}`.trim(),
    name: item.templateName,
    source: sourceMap[item.sourceType],
    status: statusMap[item.status],
  }
}
</script>

<style scoped>
.issue-results {
  max-height: 180px;
  overflow: auto;
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
}

.issue-results p {
  margin: 0;
  padding: 5px 0;
  color: #475569;
  font-size: 13px;
}
</style>
