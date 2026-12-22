<template>
  <el-tag :type="tagType" :effect="effect" size="small">{{ label }}</el-tag>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, required: true },
  label: { type: String, required: true },
  effect: { type: String, default: 'light' },
})

const tagType = computed(() => {
  if (['启用', '上架', '已发布', '已完成', '支付成功', '正常', '有效'].includes(props.status)) {
    return 'success'
  }
  if (
    ['待支付', '待发货', '待审核', '待寄回', '待退款', '低库存', '即将到期'].includes(props.status)
  ) {
    return 'warning'
  }
  if (['禁用', '下架', '已下线', '已取消', '已拒绝', '售罄', '失败'].includes(props.status)) {
    return 'danger'
  }
  return 'primary'
})
</script>

<style scoped>
.el-tag--warning {
  --el-tag-text-color: #8a4b00;
  --el-tag-bg-color: #f8ead6;
  --el-tag-border-color: #e8c99e;
}

.el-tag--success {
  --el-tag-text-color: #1f6b43;
  --el-tag-bg-color: #e6f0e9;
  --el-tag-border-color: #b9dbc8;
}
</style>
