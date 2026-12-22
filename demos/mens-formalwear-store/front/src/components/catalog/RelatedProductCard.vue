<template>
  <article class="related-product">
    <router-link
      class="related-media"
      :class="{ 'is-loaded': loaded, 'has-error': failed }"
      :to="`/products/${product.id}`"
      :aria-label="`查看${product.name}`"
    >
      <div class="media-placeholder" aria-hidden="true">
        <span></span>
      </div>
      <img
        :src="product.image"
        :alt="product.alt"
        :style="{ objectPosition: product.position }"
        @load="loaded = true"
        @error="failed = true"
      />
      <span v-if="product.soldOut" class="sold-out-label">已售罄</span>
    </router-link>
    <div class="related-copy">
      <p>{{ product.sceneLabel }} · {{ product.category }}</p>
      <h3>{{ product.name }}</h3>
      <div>
        <span>{{ formatPrice(product.price) }}</span>
        <router-link :to="`/products/${product.id}`">
          查看商品
          <ArrowUpRight :size="14" :stroke-width="1.6" />
        </router-link>
      </div>
    </div>
  </article>
</template>

<script setup>
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { formatPrice } from '@/utils/format'

defineProps({
  product: {
    type: Object,
    required: true,
  },
})

const loaded = ref(false)
const failed = ref(false)
</script>

<style scoped>
.related-product {
  min-width: 0;
}

.related-media {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  background: #ddd9d0;
}

.related-media img {
  position: absolute;
  z-index: 2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition:
    opacity 280ms ease,
    transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.related-media.is-loaded img {
  opacity: 1;
}

.related-media:hover img {
  transform: scale(1.025);
}

.media-placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  background: #ddd9d0;
  place-items: center;
}

.media-placeholder span {
  width: 22px;
  height: 22px;
  border: 1px solid rgba(2, 23, 62, 0.22);
  border-top-color: #f99418;
  border-radius: 50%;
  animation: related-spin 0.8s linear infinite;
}

.related-media.is-loaded .media-placeholder {
  display: none;
}

.sold-out-label {
  position: absolute;
  z-index: 3;
  bottom: 14px;
  left: 14px;
  padding: 7px 9px;
  color: #fff;
  background: rgba(2, 23, 62, 0.86);
  font-size: 10px;
}

.related-copy {
  padding-top: 17px;
}

.related-copy > p {
  margin: 0 0 8px;
  color: var(--text-accent-readable);
  font-size: var(--type-caption);
  letter-spacing: 0.09em;
}

.related-copy h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(19px, 1.35vw, 25px);
  font-weight: 600;
  line-height: 1.35;
}

.related-copy > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 13px;
  padding-top: 12px;
  border-top: 1px solid rgba(2, 23, 62, 0.14);
}

.related-copy > div > span {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: var(--type-compact);
}

.related-copy a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  font-size: var(--type-caption);
  text-decoration: none;
}

@keyframes related-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .media-placeholder span {
    animation: none;
  }
}
</style>
