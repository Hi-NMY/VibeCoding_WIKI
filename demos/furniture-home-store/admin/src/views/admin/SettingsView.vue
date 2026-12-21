<template>
  <div v-loading="loading" class="page-stack settings-page">
    <div class="page-toolbar">
      <p class="page-toolbar__meta">系统级业务参数调整后仅影响新订单，不修改历史订单快照。</p>
      <el-button
        type="primary"
        :loading="saving"
        :disabled="loading || Boolean(pageError)"
        @click="saveSettings"
      >
        保存设置
      </el-button>
    </div>

    <p v-if="pageError" class="page-error" role="alert">{{ pageError }}</p>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>履约服务</h2>
        <span class="muted-text">普通配送与送装一体的费用规则</span>
      </header>
      <div class="admin-panel__body settings-section">
        <div class="settings-row">
          <div>
            <h3>送装一体服务费</h3>
            <p>消费者选择送装一体时，按提交订单时刻的系统配置收取固定服务费。</p>
          </div>
          <div class="service-fee-field">
            <el-input-number
              v-model="settings.serviceFee"
              :min="0"
              :max="999999.99"
              :precision="2"
              :step="10"
              controls-position="right"
            />
            <span>元</span>
          </div>
        </div>
        <div class="settings-row">
          <div>
            <h3>普通配送费</h3>
            <p>当前模式为单商家自营，普通配送默认不收取配送费。</p>
          </div>
          <span class="fixed-setting">¥0.00</span>
        </div>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <h2>订单与售后</h2>
        <span class="muted-text">自动任务和售后时限说明</span>
      </header>
      <div class="admin-panel__body settings-section">
        <div class="settings-row">
          <div>
            <h3>待支付自动取消</h3>
            <p>待支付订单超过设定时间后自动取消并释放锁定库存。</p>
          </div>
          <span class="fixed-setting">30 分钟</span>
        </div>
        <div class="settings-row">
          <div>
            <h3>自动确认收货</h3>
            <p>待确认状态满 7 天且不存在未处理异常时自动确认。</p>
          </div>
          <span class="fixed-setting">7 天</span>
        </div>
        <div class="settings-row">
          <div>
            <h3>售后申请窗口</h3>
            <p>退货退款 7 天，免费维修 30 天；维修失败后开启额外 7 天退货窗口。</p>
          </div>
          <span class="fixed-setting">按规则</span>
        </div>
      </div>
    </section>

    <section class="admin-panel">
      <header class="admin-panel__header"><h2>通知与存储</h2></header>
      <div class="admin-panel__body settings-section">
        <div class="settings-row">
          <div>
            <h3>站内通知</h3>
            <p>订单、履约、售后和退款状态变化自动生成站内通知。</p>
          </div>
          <span class="fixed-setting">自动生成</span>
        </div>
        <div class="settings-row">
          <div>
            <h3>本地图片存储</h3>
            <p>商品、评价、售后和头像图片保存在本机 uploads 目录。</p>
          </div>
          <span class="fixed-setting">本机存储</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { getSystemSettings, updateSystemSettings } from '@/api/system/settings'

const loading = ref(false)
const saving = ref(false)
const pageError = ref('')
const settings = reactive({
  serviceFee: 0,
})

async function loadSettings() {
  loading.value = true
  pageError.value = ''
  try {
    const result = await getSystemSettings()
    settings.serviceFee = Number(result.serviceFee || 0)
  } catch (error) {
    pageError.value = error?.message || '系统设置加载失败'
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  if (saving.value) return
  saving.value = true
  pageError.value = ''
  try {
    const result = await updateSystemSettings({
      serviceFee: Number(settings.serviceFee).toFixed(2),
    })
    settings.serviceFee = Number(result.serviceFee || 0)
    ElMessage.success('系统设置已保存')
  } catch (error) {
    pageError.value = error?.message || '系统设置保存失败'
  } finally {
    saving.value = false
  }
}

onMounted(loadSettings)
</script>

<style scoped>
.settings-page {
  width: 100%;
  max-width: none;
}

.page-error {
  padding: 12px 14px;
  color: #9a4438;
  background: #f8ece9;
  border: 1px solid #eed3cd;
  border-radius: 6px;
  font-size: 12px;
}

.settings-section {
  display: grid;
}

.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  padding: 18px 2px;
}

.settings-row + .settings-row {
  border-top: 1px solid #ece5df;
}

.settings-row h3 {
  color: #2d2318;
  font-size: 13px;
  font-weight: 600;
}

.settings-row p {
  max-width: 640px;
  margin-top: 4px;
  color: #6f6257;
  font-size: 12px;
  line-height: 1.7;
}

.service-fee-field {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  color: #6f6257;
  font-size: 12px;
}

.service-fee-field :deep(.el-input-number) {
  width: 200px;
}

.fixed-setting {
  flex: 0 0 auto;
  color: #4e4339;
  font-size: 14px;
  font-weight: 560;
  white-space: nowrap;
}

@media (max-width: 620px) {
  .settings-row {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .service-fee-field,
  .service-fee-field :deep(.el-input-number) {
    width: 100%;
  }
}
</style>
