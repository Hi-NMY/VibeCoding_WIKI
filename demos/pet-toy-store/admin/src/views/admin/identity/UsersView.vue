<script setup>
import { onMounted, reactive, ref } from 'vue'
import { RefreshCw, Search, ShieldBan, UserRound } from '@lucide/vue'
import { useRoute } from 'vue-router'
import {
  getAdminUser,
  getAdminUsers,
  updateAdminUserStatus,
} from '@/api/identity/users'

const users = ref([])
const route = useRoute()
const initialKeyword = String(route.query.keyword || '')
const query = reactive({ keyword: initialKeyword, status: 'ALL' })
const applied = reactive({ keyword: initialKeyword, status: 'ALL' })
const detailOpen = ref(false)
const detailUser = ref(null)
const disableTarget = ref(null)
const disableOpen = ref(false)
const refreshLoading = ref(false)
const actionLoading = ref(false)

async function loadUsers() {
  refreshLoading.value = true
  try {
    users.value = await getAdminUsers({
      keyword: applied.keyword.trim() || undefined,
      status: applied.status === 'ALL' ? undefined : Number(applied.status),
    })
  } catch (error) {
    ElMessage.error(error?.message || '用户列表加载失败')
  } finally {
    refreshLoading.value = false
  }
}

async function applyQuery() {
  applied.keyword = query.keyword
  applied.status = query.status
  await loadUsers()
}

async function resetQuery() {
  query.keyword = ''
  query.status = 'ALL'
  await applyQuery()
}

async function refreshTable() {
  try {
    await loadUsers()
    ElMessage.success('用户列表已刷新')
  } catch {
    // loadUsers already reports the error.
  }
}

async function openDetail(user) {
  try {
    detailUser.value = await getAdminUser(user.id)
    detailOpen.value = true
  } catch (error) {
    ElMessage.error(error?.message || '用户详情加载失败')
  }
}

async function requestToggle(user) {
  if (user.status === 2) {
    await changeStatus(user, 1)
    return
  }
  disableTarget.value = user
  disableOpen.value = true
}

async function confirmDisable() {
  if (!disableTarget.value || disableTarget.value.activeBusiness > 0) return
  await changeStatus(disableTarget.value, 2)
  if (disableTarget.value?.status === 2) {
    disableOpen.value = false
    disableTarget.value = null
  }
}

async function changeStatus(user, status) {
  if (actionLoading.value) return
  actionLoading.value = true
  try {
    const updated = await updateAdminUserStatus(user.id, status)
    const index = users.value.findIndex((item) => item.id === user.id)
    Object.assign(user, updated)
    if (index >= 0) users.value[index] = updated
    if (detailUser.value?.id === user.id) detailUser.value = updated
    ElMessage.success(
      status === 2 ? '用户账号已禁用，相关会话已撤销' : '用户账号已启用',
    )
  } catch (error) {
    ElMessage.error(error?.message || '用户状态更新失败')
  } finally {
    actionLoading.value = false
  }
}

onMounted(loadUsers)
</script>

<template>
  <div class="admin-page">
    <section class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        clearable
        class="keyword-input"
        placeholder="搜索用户名、昵称或手机号"
        @keyup.enter="applyQuery"
      >
        <template #prefix>
          <Search :size="16" aria-hidden="true" />
        </template>
      </el-input>
      <el-select v-model="query.status" class="status-select">
        <el-option label="全部状态" value="ALL" />
        <el-option label="正常" value="1" />
        <el-option label="禁用" value="2" />
      </el-select>
      <el-button type="primary" @click="applyQuery">查询</el-button>
      <el-button @click="resetQuery">重置</el-button>
    </section>

    <section class="admin-panel">
      <header class="admin-panel-head">
        <div>
          <h2>用户列表</h2>
          <span>共 {{ users.length }} 位普通用户</span>
        </div>
        <el-button :loading="refreshLoading" @click="refreshTable">
          <RefreshCw :size="15" aria-hidden="true" />
          刷新
        </el-button>
      </header>

      <el-table v-loading="refreshLoading" :data="users" stripe row-key="id">
        <el-table-column label="用户" min-width="220">
          <template #default="{ row }">
            <div class="user-cell">
              <span class="user-avatar">{{ row.nickname.slice(0, 1) }}</span>
              <span>
                <strong>{{ row.nickname }}</strong>
                <small>{{ row.username }}</small>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="联系方式" min-width="140" />
        <el-table-column prop="registeredAt" label="注册时间" min-width="170" />
        <el-table-column prop="orderCount" label="订单数" width="90" align="center" />
        <el-table-column prop="petCount" label="宠物数" width="90" align="center" />
        <el-table-column label="账号状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">
              {{ row.status === 1 ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click="openDetail(row)">
              <UserRound :size="14" aria-hidden="true" />
              查看
            </el-button>
            <el-button
              text
              :type="row.status === 1 ? 'danger' : 'success'"
              :loading="actionLoading"
              @click="requestToggle(row)"
            >
              <ShieldBan :size="14" aria-hidden="true" />
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="没有匹配的用户" :image-size="72" />
        </template>
      </el-table>

      <footer class="admin-table-footer">
        <span>当前显示 {{ users.length }} 位</span>
        <el-pagination layout="prev, pager, next" :total="users.length" :page-size="10" />
      </footer>
    </section>

    <el-drawer v-model="detailOpen" title="用户摘要" size="430px" append-to-body>
      <template v-if="detailUser">
        <div class="detail-identity">
          <span class="user-avatar large">{{ detailUser.nickname.slice(0, 1) }}</span>
          <div>
            <strong>{{ detailUser.nickname }}</strong>
            <span>{{ detailUser.username }}</span>
          </div>
          <el-tag :type="detailUser.status === 1 ? 'success' : 'info'">
            {{ detailUser.status === 1 ? '正常' : '禁用' }}
          </el-tag>
        </div>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="用户编号">{{ detailUser.id }}</el-descriptions-item>
          <el-descriptions-item label="联系方式">{{ detailUser.phone }}</el-descriptions-item>
          <el-descriptions-item label="注册时间">{{ detailUser.registeredAt }}</el-descriptions-item>
          <el-descriptions-item label="订单数量">{{ detailUser.orderCount }}</el-descriptions-item>
          <el-descriptions-item label="宠物数量">{{ detailUser.petCount }}</el-descriptions-item>
          <el-descriptions-item label="进行中业务">{{ detailUser.activeBusiness }}</el-descriptions-item>
          <el-descriptions-item label="最近登录">{{ detailUser.lastLoginAt || '从未登录' }}</el-descriptions-item>
        </el-descriptions>
        <el-alert
          class="privacy-alert"
          type="info"
          :closable="false"
          show-icon
          title="用户详情不展示完整地址和宠物档案。"
        />
      </template>
    </el-drawer>

    <el-dialog v-model="disableOpen" title="禁用用户账号" width="450px">
      <div class="disable-copy">
        <span class="disable-icon"><ShieldBan :size="20" aria-hidden="true" /></span>
        <div>
          <p>确认禁用「{{ disableTarget?.nickname }}」的账号？</p>
          <span>禁用后该用户的全部登录会话将立即失效。</span>
          <el-alert
            v-if="disableTarget?.activeBusiness"
            type="warning"
            :closable="false"
            show-icon
            :title="`当前存在 ${disableTarget.activeBusiness} 项进行中订单或售后，暂不能禁用。`"
          />
        </div>
      </div>
      <template #footer>
        <el-button @click="disableOpen = false">取消</el-button>
        <el-button
          type="danger"
          :disabled="Boolean(disableTarget?.activeBusiness)"
          :loading="actionLoading"
          @click="confirmDisable"
        >
          确认禁用
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.keyword-input {
  width: 300px;
}

.status-select {
  width: 140px;
}

.user-cell {
  align-items: center;
  display: flex;
  gap: 10px;
}

.user-avatar {
  align-items: center;
  background: var(--el-color-primary-light-9);
  border-radius: 50%;
  color: var(--el-color-primary-dark-2);
  display: flex;
  flex: 0 0 36px;
  font-size: 13px;
  font-weight: 700;
  height: 36px;
  justify-content: center;
  width: 36px;
}

.user-avatar.large {
  flex-basis: 48px;
  font-size: 17px;
  height: 48px;
  width: 48px;
}

.user-cell strong,
.user-cell small {
  display: block;
}

.user-cell strong {
  font-size: 13px;
}

.user-cell small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

.detail-identity {
  align-items: center;
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.detail-identity > div {
  flex: 1;
}

.detail-identity strong,
.detail-identity div span {
  display: block;
}

.detail-identity div span {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

.privacy-alert {
  margin-top: 18px;
}

.disable-copy {
  display: flex;
  gap: 12px;
}

.disable-copy > div {
  flex: 1;
}

.disable-copy p {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 5px;
}

.disable-copy div > span {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.disable-copy :deep(.el-alert) {
  margin-top: 14px;
}

.disable-icon {
  align-items: center;
  background: var(--el-color-danger-light-9);
  border-radius: 10px;
  color: var(--el-color-danger);
  display: flex;
  flex: 0 0 40px;
  height: 40px;
  justify-content: center;
}
</style>
