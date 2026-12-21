<template>
  <section class="result-page">
    <div class="result-code">{{ code }}</div>
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
    <div class="result-actions">
      <el-button @click="router.back()">返回上一页</el-button>
      <el-button type="primary" @click="router.push('/admin/dashboard')">返回工作台</el-button>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const props = defineProps({
  statusCode: {
    type: Number,
    default: null,
  },
})

const route = useRoute()
const router = useRouter()
const code = computed(() => String(props.statusCode || route.meta.statusCode || 404))
const title = computed(() => code.value === '403' ? '暂无页面访问权限' : '未找到该管理页面')
const description = computed(() => code.value === '403'
  ? '当前账号没有访问此页面所需的菜单权限，请返回工作台继续操作。'
  : '访问地址可能已变更或内容已被移除，请检查地址或返回工作台。')
</script>

<style scoped>
.result-page {
  display: grid;
  justify-items: center;
  align-content: center;
  min-height: calc(100vh - 190px);
  padding: 40px 20px;
  text-align: center;
}

.result-code {
  color: #8c7561;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(88px, 10vw, 148px);
  line-height: 1;
}

h1 {
  margin-top: -12px;
  color: #2d2318;
  font-size: 26px;
  font-weight: 620;
}

p {
  max-width: 480px;
  margin-top: 12px;
  color: #6f6257;
  font-size: 13px;
  line-height: 1.8;
}

.result-actions {
  display: flex;
  gap: 10px;
  margin-top: 26px;
}
</style>
