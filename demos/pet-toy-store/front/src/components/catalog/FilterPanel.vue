<script setup>
import { RotateCcw, SlidersHorizontal } from '@lucide/vue'

defineProps({
  categories: {
    type: Array,
    required: true,
  },
  tagGroups: {
    type: Array,
    required: true,
  },
  selectedCategory: {
    type: String,
    required: true,
  },
  selectedFilters: {
    type: Object,
    required: true,
  },
  priceRange: {
    type: String,
    required: true,
  },
  resultCount: {
    type: Number,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['select-category', 'toggle-filter', 'select-price', 'clear'])

const priceOptions = [
  { value: 'all', label: '不限价格' },
  { value: 'under-40', label: '¥40 以下' },
  { value: '40-60', label: '¥40–60' },
  { value: 'over-60', label: '¥60 以上' },
]
</script>

<template>
  <aside class="filter-panel" aria-label="商品筛选">
    <header class="filter-head">
      <div>
        <p><SlidersHorizontal :size="16" aria-hidden="true" />筛选商品</p>
        <strong>{{ loading ? '正在筛选…' : `${resultCount} 件结果` }}</strong>
      </div>
      <button type="button" @click="emit('clear')">
        <RotateCcw :size="14" aria-hidden="true" />
        清空
      </button>
    </header>

    <section class="filter-section">
      <h2>商品分类</h2>
      <div class="option-list">
        <button
          :class="{ active: selectedCategory === 'ALL' }"
          type="button"
          @click="emit('select-category', 'ALL')"
        >
          全部
        </button>
        <button
          v-for="category in categories"
          :key="category.id"
          type="button"
          :class="{ active: selectedCategory === category.id }"
          @click="emit('select-category', category.id)"
        >
          {{ category.categoryName }}
        </button>
      </div>
    </section>

    <section class="filter-section">
      <h2>价格区间</h2>
      <div class="option-list">
        <button
          v-for="option in priceOptions"
          :key="option.value"
          type="button"
          :class="{ active: priceRange === option.value }"
          @click="emit('select-price', option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </section>

    <section v-for="group in tagGroups" :key="group.key" class="filter-section">
      <h2>{{ group.label }}</h2>
      <div class="chip-grid">
        <button
          v-for="option in group.options"
          :key="option.value"
          type="button"
          :class="{ active: selectedFilters[group.key].includes(option.value) }"
          @click="emit('toggle-filter', group.key, option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </section>
  </aside>
</template>

<style scoped>
.filter-panel {
  background: #fffdf8;
  border-radius: 18px;
  padding: 24px;
}

.filter-head {
  align-items: flex-start;
  display: flex;
  justify-content: space-between;
}

.filter-head p {
  align-items: center;
  color: var(--coral-ink);
  display: flex;
  font-size: 12px;
  font-weight: 900;
  gap: 7px;
  letter-spacing: 1.4px;
  margin: 0;
}

.filter-head strong {
  display: block;
  font-size: 18px;
  margin-top: 9px;
}

.filter-head > button {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--muted-ink);
  cursor: pointer;
  display: inline-flex;
  font-size: 12px;
  gap: 5px;
  padding: 4px 0;
}

.filter-section {
  margin-top: 30px;
}

.filter-section h2 {
  font-size: 14px;
  margin: 0 0 13px;
}

.option-list,
.chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.option-list {
  align-items: flex-start;
  flex-direction: column;
}

.option-list button,
.chip-grid button {
  background: var(--canvas);
  border: 1px solid transparent;
  border-radius: 999px;
  color: var(--muted-ink);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  padding: 8px 12px;
  text-align: left;
  transition:
    background 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.option-list button:hover,
.chip-grid button:hover,
.option-list button.active,
.chip-grid button.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}
</style>
