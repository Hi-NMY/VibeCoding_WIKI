<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, House, ShieldX } from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const props = defineProps({
  code: {
    type: String,
    default: '',
  },
})
const code = computed(() => props.code || route.meta.code || '404')
const title = computed(() => (code.value === '403' ? '没有访问权限' : '页面不存在'))
const description = computed(() =>
  code.value === '403'
    ? '当前管理员没有该菜单的访问权限，请联系管理员调整菜单权限。'
    : '当前地址不存在，或页面已经被移动。',
)
</script>

<template>
  <section class="error-card">
    <span class="error-icon"><ShieldX :size="32" aria-hidden="true" /></span>
    <strong class="error-code">{{ code }}</strong>
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
    <div class="error-actions">
      <el-button @click="router.back()">
        <ArrowLeft :size="15" aria-hidden="true" />
        返回上一页
      </el-button>
      <el-button type="primary" @click="router.push('/admin/workbench')">
        <House :size="15" aria-hidden="true" />
        返回工作台
      </el-button>
    </div>
  </section>
</template>

<style scoped>
.error-card {
  align-items: center;
  background: #ffffff;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: calc(100vh - 130px);
  padding: 48px 24px;
  text-align: center;
}

.error-icon {
  align-items: center;
  background: var(--el-color-primary-light-9);
  border-radius: 16px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  height: 64px;
  justify-content: center;
  margin-bottom: 20px;
  width: 64px;
}

.error-code {
  color: var(--el-color-primary-dark-2);
  font-size: 52px;
  line-height: 1;
}

.error-card h1 {
  font-size: 24px;
  margin: 14px 0 0;
}

.error-card p {
  color: var(--admin-text-secondary);
  font-size: 13px;
  margin: 8px 0 0;
  max-width: 430px;
}

.error-actions {
  display: flex;
  gap: 10px;
  margin-top: 24px;
}
</style>
