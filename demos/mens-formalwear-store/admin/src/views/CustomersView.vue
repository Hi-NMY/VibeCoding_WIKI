<template>
  <AdminShell
    title="顾客管理"
    description="查询顾客并维护昵称、头像、性别、生日和账号状态。手机号与密码只读。"
    breadcrumb="用户与营销"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar">
          <div class="admin-query-item">
            <span>手机号或昵称</span
            ><el-input v-model="query.keyword" placeholder="请输入手机号或昵称" clearable />
          </div>
          <div class="admin-query-item">
            <span>账号状态</span
            ><el-select v-model="query.status" placeholder="全部"
                ><el-option label="全部" value="" /><el-option label="正常" :value="1" /><el-option
                label="禁用"
                  :value="2"
            /></el-select>
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" @click="loadCustomers">查询</el-button
            ><el-button @click="resetQuery">重置</el-button>
          </div>
        </div>
      </section>
      <section class="admin-card">
        <el-table :data="filteredRows" stripe
          ><el-table-column
            prop="customerNo"
            label="顾客编号"
            width="240"
            class-name="admin-code-column" /><el-table-column
            prop="nickname"
            label="昵称"
            width="120"
          /><el-table-column
            prop="phone"
            label="手机号"
            width="150"
            class-name="admin-code-column" /><el-table-column
            prop="genderLabel"
            label="性别"
            width="80"
          /><el-table-column prop="orderCount" label="订单数" width="90" /><el-table-column
            prop="totalPaid"
            label="累计消费"
            width="120"
            ><template #default="{ row }">¥{{ row.totalPaid }}</template></el-table-column
          ><el-table-column label="状态" width="90"
            ><template #default="{ row }"
              ><AdminStatusTag
                :status="row.statusLabel"
                :label="row.statusLabel" /></template></el-table-column
          ><el-table-column prop="registeredAt" label="注册时间" min-width="180" /><el-table-column
            label="操作"
            width="190"
            fixed="right"
            ><template #default="{ row }"
              ><el-button link type="primary" @click="openDetail(row)">查看</el-button
              ><el-button link type="primary" @click="openEditor(row)">编辑资料</el-button
              ><el-button
                link
                :type="row.status === 1 ? 'danger' : 'success'"
                @click="toggleStatus(row)"
                >{{ row.status === 1 ? '禁用' : '启用' }}</el-button
              ></template
            ></el-table-column
          ></el-table
        >
      </section>
    </div>
    <el-dialog v-model="editorVisible" title="编辑顾客资料" width="520px">
      <el-form label-position="top"
        ><el-form-item label="头像"
          ><div class="customer-avatar-edit">
            <el-image
              v-if="draft.avatarUrl"
              :src="draft.avatarUrl"
              fit="cover"
              class="customer-avatar-image"
            >
              <template #loading>
                <span class="customer-avatar-state">加载中</span>
              </template>
              <template #error>
                <span class="customer-avatar-state is-error">失败</span>
              </template>
            </el-image>
            <span v-else>{{ draft.nickname?.slice(0, 1) || '客' }}</span>
            <el-upload
              :auto-upload="false"
              :show-file-list="false"
              accept="image/jpeg,image/png,image/webp,image/gif"
              :disabled="avatarUploading"
              :on-change="uploadAvatar"
            >
              <el-button :loading="avatarUploading">上传头像</el-button>
            </el-upload>
          </div></el-form-item
        ><el-form-item label="手机号"
          ><el-input :model-value="activeRow?.phone" disabled /></el-form-item
        ><el-form-item label="昵称"><el-input v-model="draft.nickname" /></el-form-item
        ><el-form-item label="性别"
          ><el-radio-group v-model="draft.gender"
            ><el-radio :value="1">男</el-radio><el-radio :value="2">女</el-radio
            ><el-radio :value="3">未设置</el-radio></el-radio-group
          ></el-form-item
        ><el-form-item label="生日"
          ><el-date-picker
            v-model="draft.birthday"
            type="date"
            value-format="YYYY-MM-DD"
            style="width: 100%" /></el-form-item
      ></el-form>
      <template #footer
        ><el-button @click="editorVisible = false">取消</el-button
        ><el-button type="primary" @click="saveEditor">保存</el-button></template
      >
    </el-dialog>
    <el-drawer v-model="detailVisible" title="顾客详情" size="760px">
      <div v-loading="detailLoading" class="customer-detail">
        <el-descriptions v-if="detail?.customer" :column="2" border>
          <el-descriptions-item label="顾客">
            {{ detail.customer.nickname }}
          </el-descriptions-item>
          <el-descriptions-item label="手机号">
            {{ detail.customer.phone }}
          </el-descriptions-item>
          <el-descriptions-item label="订单数">
            {{ detail.customer.orderCount }}
          </el-descriptions-item>
          <el-descriptions-item label="累计消费">
            ¥{{ detail.customer.totalPaid }}
          </el-descriptions-item>
          <el-descriptions-item label="注册时间" :span="2">
            {{ detail.customer.registeredAt }}
          </el-descriptions-item>
        </el-descriptions>
        <el-tabs v-if="detail" v-model="detailTab">
          <el-tab-pane :label="`优惠券 ${detail.coupons.length}`" name="coupons">
            <el-table :data="detail.coupons" size="small">
              <el-table-column
                prop="couponNo"
                label="用户券编号"
                min-width="240"
                class-name="admin-code-column"
              />
              <el-table-column prop="templateName" label="券名称" min-width="180" />
              <el-table-column label="状态" width="100">
                <template #default="{ row }">{{ couponStatusLabel(row.status) }}</template>
              </el-table-column>
              <el-table-column prop="validEnd" label="有效期结束" min-width="180" />
            </el-table>
          </el-tab-pane>
          <el-tab-pane :label="`售后 ${detail.afterSales.length}`" name="afterSales">
            <el-table :data="detail.afterSales" size="small">
              <el-table-column
                prop="afterSaleNo"
                label="售后编号"
                min-width="240"
                class-name="admin-code-column"
              />
              <el-table-column label="类型" width="100">
                <template #default="{ row }">{{ afterSaleTypeLabel(row.afterSaleType) }}</template>
              </el-table-column>
              <el-table-column label="状态" width="100">
                <template #default="{ row }">{{ afterSaleStatusLabel(row.status) }}</template>
              </el-table-column>
              <el-table-column label="退款金额" width="120">
                <template #default="{ row }">¥{{ row.totalRefundAmount }}</template>
              </el-table-column>
              <el-table-column prop="appliedAt" label="申请时间" min-width="180" />
            </el-table>
          </el-tab-pane>
          <el-tab-pane :label="`评价 ${detail.reviews.length}`" name="reviews">
            <el-table :data="detail.reviews" size="small">
              <el-table-column
                prop="reviewNo"
                label="评价编号"
                min-width="230"
                class-name="admin-code-column"
              />
              <el-table-column prop="productName" label="商品" min-width="180" />
              <el-table-column prop="rating" label="评分" width="80" />
              <el-table-column prop="createdAt" label="评价时间" min-width="180" />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-drawer>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import {
  getCustomerDetail,
  getCustomers,
  updateCustomer,
  updateCustomerStatus,
} from '@/api/customer/customers'
import { uploadAdminFiles } from '@/api/files'

const rows = ref([])
const query = reactive({ keyword: '', status: '' })
const editorVisible = ref(false)
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailTab = ref('coupons')
const detail = ref(null)
const activeRow = ref(null)
const avatarUploading = ref(false)
const draft = reactive({ nickname: '', avatarUrl: '', gender: 1, birthday: '' })
const filteredRows = computed(() => rows.value)
document.title = '顾客管理 · 正式男士正装运营管理'

async function loadCustomers() {
  rows.value = (await getCustomers(query)).map((row) => ({
    ...row,
    genderLabel: row.gender === 1 ? '男' : row.gender === 2 ? '女' : '未设置',
    statusLabel: row.status === 1 ? '正常' : '禁用',
  }))
}

function resetQuery() {
  query.keyword = ''
  query.status = ''
  loadCustomers()
}

function openEditor(row) {
  activeRow.value = row
  Object.assign(draft, {
    nickname: row.nickname,
    avatarUrl: row.avatarUrl || '',
    gender: row.gender || 3,
    birthday: row.birthday || '',
  })
  editorVisible.value = true
}
async function saveEditor() {
  await updateCustomer({
    id: activeRow.value.id,
    nickname: draft.nickname,
    avatarUrl: draft.avatarUrl || null,
    gender: draft.gender,
    birthday: draft.birthday || null,
  })
  editorVisible.value = false
  await loadCustomers()
  ElMessage.success('顾客资料已保存')
}

async function uploadAvatar(uploadFile) {
  if (!uploadFile.raw) {
    return
  }
  avatarUploading.value = true
  try {
    const uploaded = await uploadAdminFiles('avatar', [uploadFile.raw], 'B-P15')
    draft.avatarUrl = uploaded[0]?.url || draft.avatarUrl
    ElMessage.success('头像上传成功')
  } catch (error) {
    ElMessage.error(error?.message || '头像上传失败')
  } finally {
    avatarUploading.value = false
  }
}
async function toggleStatus(row) {
  const action = row.status === 1 ? '禁用' : '启用'
  const confirmed = await ElMessageBox.confirm(`确认${action}顾客“${row.nickname}”？`, `${action}账号`, {
    type: 'warning',
  })
    .then(() => true)
    .catch(() => false)
  if (!confirmed) {
    return
  }
  await updateCustomerStatus({ id: row.id, status: row.status === 1 ? 2 : 1 })
  await loadCustomers()
  ElMessage.success(`顾客账号已${action}`)
}

async function openDetail(row) {
  detailVisible.value = true
  detailLoading.value = true
  detail.value = null
  try {
    detail.value = await getCustomerDetail(row.id)
  } catch (error) {
    ElMessage.error(error?.message || '顾客详情加载失败')
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

function couponStatusLabel(status) {
  return { 1: '未使用', 2: '已冻结', 3: '已使用', 4: '已过期' }[status] || '未知'
}

function afterSaleTypeLabel(type) {
  return { 1: '仅退款', 2: '退货退款', 3: '换货' }[type] || '未知'
}

function afterSaleStatusLabel(status) {
  return (
    {
      1: '待审核',
      2: '已拒绝',
      3: '待寄回',
      4: '待收货',
      5: '待退款',
      6: '待补发',
      7: '已补发',
      8: '已完成',
      9: '已取消',
      10: '已关闭',
    }[status] || '未知'
  )
}

onMounted(loadCustomers)
</script>

<style scoped>
.customer-avatar-edit {
  display: flex;
  align-items: center;
  gap: 14px;
}

.customer-avatar-edit > .el-image,
.customer-avatar-edit > span {
  display: grid;
  width: 56px;
  height: 56px;
  overflow: hidden;
  color: #fff;
  background: var(--el-color-primary);
  border-radius: 50%;
  font-size: 18px;
  place-items: center;
}

.customer-avatar-state {
  display: grid;
  width: 100%;
  height: 100%;
  color: #fff;
  background: var(--el-color-primary);
  font-size: 11px;
  place-items: center;
}

.customer-avatar-state.is-error {
  background: var(--el-color-danger);
}

.customer-detail {
  display: grid;
  gap: 20px;
  min-height: 320px;
}
</style>
