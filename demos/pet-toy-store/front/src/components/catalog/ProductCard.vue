<script setup>
import { ArrowUpRight, Star } from '@lucide/vue'
import { formatMoney } from '@/utils/format'

defineProps({
  product: {
    type: Object,
    required: true,
  },
  compact: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <article class="product-card" :class="{ compact }">
    <RouterLink
      class="product-image-link"
      :to="`/products/${product.id}`"
      :aria-label="`查看${product.name}详情`"
    >
      <img :src="product.image" :alt="product.name" loading="lazy" />
      <span class="product-tag">{{ product.tag }}</span>
      <span class="details-mark" aria-hidden="true">
        <ArrowUpRight :size="17" />
      </span>
    </RouterLink>
    <div class="product-copy">
      <div>
        <p class="product-category">{{ product.category }}</p>
        <h3>
          <RouterLink :to="`/products/${product.id}`">{{
            product.name
          }}</RouterLink>
        </h3>
        <p class="product-meta">{{ product.meta }}</p>
      </div>
      <div class="price-block">
        <strong>{{ formatMoney(product.price) }}</strong>
        <small v-if="product.rating !== undefined && product.rating !== null">
          <Star :size="12" fill="currentColor" aria-hidden="true" />{{ product.rating }}
        </small>
      </div>
    </div>
  </article>
</template>

<style scoped>
.product-card {
  background: #fffdf8;
  border-radius: 18px;
  box-shadow: 0 14px 34px rgba(37, 54, 69, 0.08);
  min-width: 0;
  overflow: hidden;
  padding: 11px;
  transition:
    box-shadow 220ms ease,
    transform 220ms ease;
}

.product-card:hover {
  box-shadow: 0 20px 46px rgba(37, 54, 69, 0.14);
  transform: translateY(-4px);
}

.product-image-link {
  border-radius: 12px;
  display: block;
  overflow: hidden;
  position: relative;
}

.product-image-link img {
  aspect-ratio: 4 / 3;
  display: block;
  object-fit: cover;
  width: 100%;
}

.product-tag {
  background: var(--sun);
  border-radius: 6px;
  color: var(--ink);
  font-size: 11px;
  font-weight: 900;
  left: 12px;
  padding: 7px 10px;
  position: absolute;
  top: 12px;
}

.details-mark {
  align-items: center;
  background: var(--ink);
  border-radius: 50%;
  bottom: 12px;
  color: #fff;
  display: flex;
  height: 34px;
  justify-content: center;
  opacity: 0;
  position: absolute;
  right: 12px;
  transform: translateY(5px);
  transition:
    opacity 180ms ease,
    transform 180ms ease;
  width: 34px;
}

.product-card:hover .details-mark {
  opacity: 1;
  transform: translateY(0);
}

.product-copy {
  align-items: end;
  display: flex;
  gap: 16px;
  justify-content: space-between;
  padding: 17px 7px 7px;
}

.product-category {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1px;
  margin: 0 0 7px;
}

.product-copy h3 {
  font-size: 21px;
  letter-spacing: -0.6px;
  margin: 0;
}

.product-copy h3 a {
  color: var(--ink);
  text-decoration: none;
}

.product-meta {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.5;
  margin: 6px 0 0;
}

.price-block {
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.price-block strong {
  color: var(--coral-ink);
  font-size: 22px;
  white-space: nowrap;
}

.price-block small {
  align-items: center;
  color: #8a6a20;
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 3px;
}

.compact {
  box-shadow: none;
  padding: 14px;
}

.compact .product-copy {
  padding: 16px 8px 8px;
}

.compact .product-copy h3 {
  font-size: 18px;
}

.compact .price-block strong {
  font-size: 19px;
}
</style>
