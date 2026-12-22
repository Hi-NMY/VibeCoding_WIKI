<template>
  <div class="admin-status-page">
    <div class="status-card">
      <p class="status-code">{{ code }}</p>
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
      <div>
        <el-button type="primary" @click="$router.push(primaryTo)">{{
          primaryLabel
        }}</el-button><el-button @click="$router.back()">返回上一页</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  code: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  primaryLabel: { type: String, default: '返回工作台' },
  primaryTo: { type: String, default: '/workbench' },
})
</script>

<style scoped>
.admin-status-page {
  display: grid;
  min-height: 100vh;
  padding: 24px;
  background: var(--admin-page-bg);
  place-items: center;
}

.status-card {
  width: min(620px, 100%);
  padding: 48px 38px;
  text-align: center;
  background: #fff;
  border: 1px solid var(--admin-border-base);
  border-radius: 8px;
}

.status-code {
  margin: 0;
  color: #7b8492;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 96px;
  line-height: 1;
}

.status-card h1 {
  margin: 18px 0 0;
  font-size: 26px;
}

.status-card > p:not(.status-code) {
  margin: 12px 0 0;
  color: var(--admin-text-secondary);
  font-size: 13px;
  line-height: 1.7;
}

.status-card > div {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 28px;
}
</style>
