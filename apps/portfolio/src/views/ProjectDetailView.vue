<template>
  <ProjectCase v-if="project" :project="project" />
  <UnavailableMessage
    v-else
    title="未找到这个项目"
    description="项目不存在或已从公开清单中移除。"
  />
</template>

<script setup>
import { computed } from 'vue'

import ProjectCase from '@/components/ProjectCase.vue'
import UnavailableMessage from '@/components/UnavailableMessage.vue'
import { findProjectBySlug } from '@/data/projects'

const props = defineProps({
  slug: {
    type: String,
    required: true,
  },
})

const project = computed(() => findProjectBySlug(props.slug))
</script>
