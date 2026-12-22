<template>
  <div class="admin-stat-card">
    <div class="stat-icon" :class="`is-${tone}`">
      <component :is="icon" :size="20" :stroke-width="1.7" />
    </div>
    <div>
      <p>{{ label }}</p>
      <strong>{{ value }}</strong>
      <span v-if="note" :class="`is-${tone}`">{{ note }}</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  note: { type: String, default: '' },
  tone: { type: String, default: 'primary' },
  icon: { type: [Object, Function], required: true },
})
</script>

<style scoped>
.admin-stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
  min-height: 112px;
  padding: 18px;
  background: #fff;
  border: 1px solid var(--admin-border-base);
  border-radius: 8px;
}

.stat-icon {
  display: grid;
  flex: 0 0 auto;
  width: 44px;
  height: 44px;
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  border-radius: 50%;
  place-items: center;
}

.stat-icon.is-success {
  color: var(--el-color-success);
  background: var(--el-color-success-light-9);
}

.stat-icon.is-warning {
  color: var(--el-color-warning);
  background: var(--el-color-warning-light-9);
}

.stat-icon.is-danger {
  color: var(--el-color-danger);
  background: var(--el-color-danger-light-9);
}

.admin-stat-card p {
  margin: 0;
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.admin-stat-card strong {
  display: block;
  margin-top: 5px;
  color: var(--admin-text-primary);
  font-size: 27px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.admin-stat-card span {
  display: block;
  margin-top: 4px;
  color: var(--el-color-primary);
  font-size: 12px;
}

.admin-stat-card span.is-success {
  color: var(--el-color-success);
}

.admin-stat-card span.is-warning {
  color: var(--el-color-warning);
}

.admin-stat-card span.is-danger {
  color: var(--el-color-danger);
}
</style>
