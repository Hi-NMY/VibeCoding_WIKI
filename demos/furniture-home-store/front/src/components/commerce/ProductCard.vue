<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowUpRight, Columns3, Heart } from '@lucide/vue'
import { formatPrice } from '@/data/catalog'

const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
  favorited: {
    type: Boolean,
    default: false,
  },
  compared: {
    type: Boolean,
    default: false,
  },
  compact: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['favorite', 'compare'])
const loaded = ref(false)
const failed = ref(false)
const imageSrc = computed(() => props.product.image)

watch(
  () => props.product.id,
  () => {
    loaded.value = false
    failed.value = false
  },
)
</script>

<template>
  <article class="product-card" :class="{ 'is-compact': compact }">
    <RouterLink
      class="product-card-main"
      :to="`/products/${product.id}`"


    >
      <figure class="product-card-media" :class="{ 'is-loaded': loaded, 'is-failed': failed }">
        <img
          v-if="!failed"
          :src="imageSrc"
          :srcset="
            product.imageSmall && product.imageSmall !== product.image
              ? `${product.imageSmall} 960w, ${product.image} 1600w`
              : undefined
          "
          sizes="(max-width: 760px) 100vw, (max-width: 1180px) 50vw, 33vw"
          :alt="product.alt"
          loading="lazy"
          @load="loaded = true"
          @error="failed = true"
        />
        <span v-if="!loaded && !failed" class="image-skeleton" aria-hidden="true"></span>
        <span v-if="failed" class="image-fallback">图片暂时无法显示</span>
        <span class="product-scene">{{ product.sceneName }}</span>
      </figure>

      <div class="product-card-copy">
        <div>
          <p>{{ product.categoryName }} · {{ product.style }}</p>
          <h3>{{ product.name }}</h3>
        </div>
        <ArrowUpRight :size="20" :stroke-width="1.4" />
      </div>

      <p class="product-card-description">{{ product.summary }}</p>
      <p class="product-card-price">{{ formatPrice(product.price) }}</p>
    </RouterLink>

    <div class="product-card-actions">
      <button
        type="button"
        :class="{ 'is-active': favorited }"
        :aria-pressed="favorited"
        @click="emit('favorite', product)"
      >
        <Heart :size="17" :stroke-width="1.5" />
        {{ favorited ? '已收藏' : '收藏' }}
      </button>
      <button
        type="button"
        :class="{ 'is-active': compared }"
        :aria-pressed="compared"
        @click="emit('compare', product)"
      >
        <Columns3 :size="17" :stroke-width="1.5" />
        {{ compared ? '已加入对比' : '加入对比' }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.product-card {
  min-width: 0;
}

.product-card-main {
  display: block;
  color: inherit;
  text-decoration: none;
}

.product-card-media {
  position: relative;
  aspect-ratio: 4 / 5;
  margin: 0;
  overflow: hidden;
  background: #e7dfd6;
}

.product-card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.025);
  transition:
    opacity 420ms ease,
    transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
}

.product-card-media.is-loaded img {
  opacity: 1;
  transform: scale(1);
}

.product-card:hover .product-card-media.is-loaded img,
.product-card-main:focus-visible .product-card-media.is-loaded img {
  transform: scale(1.035);
}

.image-skeleton {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(100deg, transparent 20%, rgb(251 248 244 / 58%) 42%, transparent 64%) -100% 0 /
      220% 100%,
    #e7dfd6;
  animation: image-shimmer 1.8s ease-in-out infinite;
}

.image-fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  color: #66594d;
  font-size: 12px;
  text-align: center;
}

.product-scene {
  position: absolute;
  top: 14px;
  left: 14px;
  padding: 6px 9px;
  color: #fbf8f4;
  background: rgb(45 35 24 / 72%);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  backdrop-filter: blur(8px);
}

.product-card-copy {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding-top: 17px;
}

.product-card-copy p {
  margin: 0 0 5px;
  color: #7a563d;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.product-card-copy h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 26px;
  font-weight: 500;
  line-height: 1.25;
}

.product-card-copy svg {
  flex: 0 0 auto;
  margin-top: 5px;
  transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

.product-card-main:hover .product-card-copy svg,
.product-card-main:focus-visible .product-card-copy svg {
  transform: translate(4px, -4px);
}

.product-card-description {
  display: -webkit-box;
  overflow: hidden;
  margin: 10px 0 0;
  color: #66594d;
  font-size: 13px;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.product-card-price {
  margin: 12px 0 0;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.03em;
}

.product-card-actions {
  display: flex;
  gap: 18px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgb(45 35 24 / 12%);
}

.product-card-actions button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  color: #66594d;
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  transition: color 180ms ease;
}

.product-card-actions button:hover,
.product-card-actions button:focus-visible,
.product-card-actions button.is-active {
  color: #7a563d;
}

.is-compact .product-card-media {
  aspect-ratio: 4 / 4.6;
}

@keyframes image-shimmer {
  to {
    background-position: 180% 0, 0 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .product-card-media img {
    transition: opacity 150ms ease;
    transform: none;
  }

  .image-skeleton {
    animation: none;
  }
}
</style>
