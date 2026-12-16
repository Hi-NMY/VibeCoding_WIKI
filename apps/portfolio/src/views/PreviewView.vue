<template>
  <DemoPreview
    v-if="project && validSide"
    :project="project"
    :initial-side="side"
    :auto-start="true"
  />
  <UnavailableMessage
    v-else
    title="无法打开演示"
    description="项目或演示端不存在，请返回项目目录重新选择。"
  />
</template>

<script setup>
import { computed } from 'vue'

import DemoPreview from '@/components/DemoPreview.vue'
import UnavailableMessage from '@/components/UnavailableMessage.vue'
import { findProjectBySlug } from '@/data/projects'

const props = defineProps({
  slug: {
    type: String,
    required: true,
  },
  side: {
    type: String,
    required: true,
  },
})

const project = computed(() => findProjectBySlug(props.slug))
const validSide = computed(() => ['front', 'admin'].includes(props.side))
</script>
