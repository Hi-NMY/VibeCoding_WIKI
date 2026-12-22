<template>
  <div class="scene-page">
    <SiteHeader />

    <main>
      <section class="scene-hero" aria-labelledby="scene-title">
        <img
          :src="scene.image"
          :alt="`${scene.title}场景正装`"
          :style="{ objectPosition: scene.position }"
        />
        <div class="scene-shade"></div>
        <div class="scene-hero-inner">
          <nav class="scene-breadcrumb" aria-label="面包屑">
            <router-link to="/">首页</router-link>
            <span>/</span>
            <span>场景指南</span>
            <span>/</span>
            <span>{{ scene.title }}</span>
          </nav>
          <p>{{ scene.eyebrow }}</p>
          <h1 id="scene-title">{{ scene.title }}</h1>
          <div class="scene-hero-footer">
            <p>{{ scene.subtitle }}</p>
            <span>FORMAL WEAR / SCENE EDIT</span>
          </div>
        </div>
      </section>

      <nav class="scene-switcher" aria-label="场景切换">
        <router-link
          v-for="item in scenes"
          :key="item.slug"
          :to="`/scenes/${item.slug}`"
          :class="{ active: item.slug === scene.slug }"
        >
          <small>{{ item.key === 'commute' ? '01' : item.key === 'meeting' ? '02' : '03' }}</small>
          <span>{{ item.title }}</span>
          <i></i>
        </router-link>
      </nav>

      <section class="scene-story">
        <div class="scene-story-heading">
          <p>DRESS FOR THE MOMENT</p>
          <h2>把场景读清楚，<br />再决定穿什么。</h2>
        </div>
        <div class="scene-story-copy">
          <p>{{ scene.description }}</p>
          <div class="scene-principles">
            <article v-for="(principle, index) in storyPrinciples" :key="principle.title">
              <span>0{{ index + 1 }}</span>
              <h3>{{ principle.title }}</h3>
              <p>{{ principle.text }}</p>
            </article>
          </div>
        </div>
      </section>

      <section class="scene-coupon">
        <div>
          <p>SCENE PRIVILEGE</p>
          <h2>{{ scene.couponTitle }}</h2>
          <span>场景优惠券仅覆盖对应场景商品，可与会员权益同时使用。</span>
        </div>
        <div class="coupon-actions">
          <button type="button" @click="claimCoupon">
            {{ scene.couponLabel }}
            <Ticket :size="17" :stroke-width="1.6" />
          </button>
          <router-link to="/coupons">
            查看优惠券中心
            <ArrowUpRight :size="16" :stroke-width="1.6" />
          </router-link>
        </div>
      </section>

      <section class="scene-products">
        <header>
          <div>
            <p class="section-kicker">SCENE SELECTION</p>
            <h2>为{{ scene.title }}挑选</h2>
          </div>
          <router-link :to="`/products`">
            浏览全部商品
            <ArrowUpRight :size="16" :stroke-width="1.6" />
          </router-link>
        </header>
        <div class="scene-product-grid">
          <RelatedProductCard
            v-for="product in sceneProducts"
            :key="product.id"
            :product="product"
          />
        </div>
      </section>

      <section class="scene-outfits">
        <header>
          <div>
            <p class="section-kicker">CURATED OUTFITS</p>
            <h2>成套搭配建议</h2>
          </div>
          <span>从单品到完整造型，保持同一场景下的比例与层次。</span>
        </header>
        <div class="outfit-grid">
          <article v-for="outfit in sceneOutfits" :key="outfit.id">
            <router-link
              class="outfit-cover"
              :to="`/outfits/${outfit.id}`"
              :aria-label="`查看${outfit.name}`"
            >
              <img
                :src="outfit.cover"
                :alt="outfit.name"
                :style="{ objectPosition: outfit.position }"
              />
              <span>
                查看搭配
                <ArrowUpRight :size="16" :stroke-width="1.6" />
              </span>
            </router-link>
            <div>
              <p>{{ outfit.sceneLabel }} / OUTFIT</p>
              <h3>{{ outfit.name }}</h3>
              <p>{{ outfit.summary }}</p>
            </div>
          </article>
        </div>
      </section>

      <section class="scene-next">
        <p>NEXT SCENE</p>
        <router-link :to="`/scenes/${nextScene.slug}`">
          <span>{{ nextScene.title }}</span>
          <ArrowUpRight :size="30" :stroke-width="1.3" />
        </router-link>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowUpRight, Ticket } from '@lucide/vue'

import RelatedProductCard from '@/components/catalog/RelatedProductCard.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { findScene, getProductsByIds, scenes } from '@/data/catalog'
import { getPublicProductsByIds } from '@/api/catalog/products'
import { claimCoupon as claimCouponRequest, getPublicCoupons } from '@/api/marketing/coupons'
import { getScene, getSceneOutfits } from '@/api/marketing/content'
import { useAuthStore } from '@/store/modules/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { showToast } = useToast()
const scene = ref(findScene(route.params.sceneSlug))
const sceneProducts = ref(getProductsByIds(scene.value.productIds))
const sceneOutfits = ref([])
const backendScene = ref(null)
const nextScene = computed(() => {
  const index = scenes.findIndex((item) => item.slug === scene.value.slug)
  return scenes[(index + 1) % scenes.length]
})

const storyPrinciples = computed(() => {
  if (scene.value.key === 'commute') {
    return [
      { title: '轻量结构', text: '减少厚重衬里，保持肩线清晰，同时方便长时间移动。' },
      { title: '抗皱面料', text: '选择恢复性更好的羊毛混纺，让办公室与通勤之间保持平整。' },
      { title: '单西层次', text: '用单西、衬衫与西裤建立轻层次，下班后也能自然转入休闲场合。' },
    ]
  }
  if (scene.value.key === 'wedding') {
    return [
      { title: '完整结构', text: '三件套提供仪式所需的完整感，也能在晚宴中调整穿着方式。' },
      { title: '低光光泽', text: '深海蓝与真丝材质在暖光下呈现克制而清晰的光泽。' },
      { title: '呼应关系', text: '领带、口袋巾和腰封形成低声量呼应，不抢主角。' },
    ]
  }
  return [
    { title: '稳定底色', text: '深海蓝与石墨灰能让会议冷光下的轮廓保持清晰。' },
    { title: '完整领口', text: '浅蓝衬衫提供面部提亮，温莎领保持正式而不过分锋利。' },
    { title: '安静配饰', text: '领带宽度接近驳领，避免造型出现过多视觉焦点。' },
  ]
})

watch(
  () => route.params.sceneSlug,
  loadScene,
  { immediate: true },
)

async function loadScene(slug) {
  const fallback = findScene(slug)
  scene.value = fallback
  sceneProducts.value = getProductsByIds(fallback.productIds)
  sceneOutfits.value = []
  try {
    const [content, contentOutfits] = await Promise.all([
      getScene(slug),
      getSceneOutfits(slug),
    ])
    const contentProducts = await getPublicProductsByIds(content.productIds || [])
    backendScene.value = content
    const productMap = new Map(contentProducts.map((item) => [String(item.id), item]))
    sceneProducts.value = (content.productIds || [])
      .map((id) => productMap.get(String(id)))
      .filter(Boolean)
      .map((item) => ({
        ...item,
        image: item.mainImage,
        alt: item.name,
        price: Number(item.minPrice || 0),
        soldOut: Number(item.totalStock || 0) <= 0,
        category: item.categoryName || '',
        sceneLabel: item.sceneNames?.[0] || '',
        position: 'center center',
      }))
    sceneOutfits.value = contentOutfits.map((item, index) => ({
      id: item.id,
      name: item.title,
      cover: item.coverUrl || fallback.image,
      position: index % 2 ? 'center 42%' : 'center center',
      summary: item.summary || item.subtitle || '',
      sceneLabel: item.title,
    }))
    scene.value = {
      ...fallback,
      title: content.title || fallback.title,
      eyebrow: content.subtitle || fallback.eyebrow,
      subtitle: content.summary || fallback.subtitle,
      description: content.bodyText || content.summary || fallback.description,
      image: content.coverUrl || fallback.image,
      couponTitle: '场景专属优惠',
      couponLabel: '领取场景优惠券',
    }
  } catch {
    showToast('场景内容加载失败，已展示当前可用的品牌指南')
  } finally {
    document.title = `${scene.value.title} · 正式男士正装`
  }
}

async function claimCoupon() {
  if (!authStore.isAuthenticated) {
    router.push(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
    return
  }
  try {
    const coupons = await getPublicCoupons({ scopeType: 3 })
    const matched = coupons.find(
      (item) =>
        String(item.sceneId) === String(backendScene.value?.sceneId) &&
        item.claimedQuantity < item.totalQuantity,
    )
    if (!matched) {
      showToast('当前场景暂无可领取优惠券')
      return
    }
    await claimCouponRequest(matched.id)
    showToast(`${matched.templateName}领取成功`)
  } catch {
    showToast('优惠券领取失败，请稍后重试')
  }
}
</script>

<style scoped>
.scene-page {
  --ink: #02173e;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --orange: #f99418;
  --muted: #69717d;
  --line: rgba(2, 23, 62, 0.14);
  min-height: 100vh;
  overflow: clip;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.scene-page * {
  box-sizing: border-box;
}

.scene-page a {
  color: inherit;
  text-decoration: none;
}

.scene-page button {
  font: inherit;
  cursor: pointer;
}

.scene-hero {
  position: relative;
  min-height: min(940px, 94vh);
  overflow: hidden;
  color: #fff;
  background: var(--ink);
}

.scene-hero > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.76) contrast(1.04);
}

.scene-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(2, 12, 32, 0.8), rgba(2, 12, 32, 0.1) 58%, rgba(2, 12, 32, 0.46)),
    linear-gradient(180deg, rgba(2, 12, 32, 0.46), transparent 28%, rgba(2, 12, 32, 0.72));
}

.scene-hero-inner {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  min-height: min(940px, 94vh);
  margin-inline: auto;
  padding: 142px 0 52px;
}

.scene-breadcrumb {
  display: flex;
  gap: 10px;
  color: rgba(255, 255, 255, 0.58);
  font-size: 10px;
}

.scene-hero-inner > p {
  margin: auto 0 0;
  color: rgba(255, 255, 255, 0.62);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.13em;
}

.scene-hero h1 {
  max-width: 1050px;
  margin: 22px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(100px, 10vw, 200px);
  font-weight: 600;
  line-height: 0.9;
  letter-spacing: -0.09em;
}

.scene-hero-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
  margin-top: 44px;
  padding-top: 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.22);
}

.scene-hero-footer p {
  max-width: 520px;
  margin: 0;
  color: rgba(255, 255, 255, 0.7);
  font-size: 15px;
  line-height: 1.85;
}

.scene-hero-footer span {
  color: rgba(255, 255, 255, 0.42);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.12em;
}

.scene-switcher {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin: -1px auto 0;
}

.scene-switcher a {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 16px;
  align-items: center;
  min-height: 86px;
  padding: 18px 24px;
  color: rgba(2, 23, 62, 0.52);
  background: var(--paper-deep);
  border-right: 1px solid var(--line);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.scene-switcher a:first-child {
  border-left: 1px solid var(--line);
}

.scene-switcher a.active {
  color: #fff;
  background: var(--ink);
}

.scene-switcher small {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
}

.scene-switcher span {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 19px;
}

.scene-switcher i {
  position: absolute;
  right: 22px;
  width: 7px;
  height: 7px;
  background: currentColor;
  border-radius: 50%;
  opacity: 0;
}

.scene-switcher a.active i {
  opacity: 1;
}

.scene-story {
  display: grid;
  grid-template-columns: minmax(360px, 0.9fr) minmax(520px, 1.1fr);
  gap: clamp(70px, 10vw, 170px);
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
  padding: clamp(100px, 8vw, 150px) 0;
}

.scene-story-heading > p,
.section-kicker,
.scene-coupon > div > p {
  margin: 0;
  color: rgba(2, 23, 62, 0.46);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.13em;
}

.scene-story-heading h2 {
  margin: 28px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(56px, 5vw, 96px);
  font-weight: 600;
  line-height: 1.08;
  letter-spacing: -0.07em;
}

.scene-story-copy > p {
  max-width: 690px;
  margin: 0;
  color: var(--muted);
  font-size: 16px;
  line-height: 1.9;
}

.scene-principles {
  margin-top: 44px;
}

.scene-principles article {
  display: grid;
  grid-template-columns: 50px minmax(140px, 0.5fr) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
  padding: 25px 0;
  border-top: 1px solid var(--line);
}

.scene-principles article:last-child {
  border-bottom: 1px solid var(--line);
}

.scene-principles span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
}

.scene-principles h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 22px;
  font-weight: 600;
}

.scene-principles p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.scene-coupon {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 60px;
  padding: clamp(54px, 5vw, 78px) max(clamp(24px, 3.75vw, 96px), calc((100vw - 1680px) / 2));
  color: #fff;
  background: var(--ink);
}

.scene-coupon > div > p {
  color: rgba(255, 255, 255, 0.46);
}

.scene-coupon h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(36px, 3.4vw, 62px);
  font-weight: 600;
  letter-spacing: -0.05em;
}

.scene-coupon > div > span {
  display: block;
  max-width: 650px;
  margin-top: 18px;
  color: rgba(255, 255, 255, 0.56);
  font-size: 12px;
  line-height: 1.8;
}

.coupon-actions {
  display: flex;
  align-items: center;
  gap: 24px;
}

.coupon-actions button {
  display: flex;
  align-items: center;
  gap: 22px;
  min-height: 54px;
  padding: 0 20px;
  color: var(--ink);
  background: var(--orange);
  border: 0;
  font-size: 12px;
  font-weight: 650;
}

.coupon-actions a {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-bottom: 6px;
  color: rgba(255, 255, 255, 0.7);
  border-bottom: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 10px;
  white-space: nowrap;
}

.scene-products,
.scene-outfits {
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
}

.scene-products {
  padding: clamp(100px, 8vw, 150px) 0;
}

.scene-products > header,
.scene-outfits > header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
}

.scene-products h2,
.scene-outfits h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(54px, 4.7vw, 86px);
  font-weight: 600;
  letter-spacing: -0.06em;
}

.scene-products > header > a {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line);
  font-size: 10px;
}

.scene-product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(24px, 2.5vw, 42px);
  margin-top: 48px;
}

.scene-outfits {
  padding-bottom: clamp(100px, 8vw, 150px);
}

.scene-outfits > header > span {
  max-width: 430px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.outfit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(28px, 3.5vw, 60px);
  margin-top: 48px;
}

.outfit-cover {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 16 / 10;
  background: #ddd9d0;
}

.outfit-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.outfit-cover:hover img {
  transform: scale(1.025);
}

.outfit-cover > span {
  position: absolute;
  right: 18px;
  bottom: 18px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  color: #fff;
  background: rgba(2, 23, 62, 0.82);
  font-size: 9px;
}

.outfit-grid article > div {
  padding-top: 20px;
  border-top: 1px solid var(--line);
}

.outfit-grid article > div > p:first-child {
  margin: 0;
  color: var(--orange);
  font-size: 9px;
  letter-spacing: 0.09em;
}

.outfit-grid h3 {
  margin: 9px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(24px, 1.9vw, 34px);
  font-weight: 600;
}

.outfit-grid article > div > p:last-child {
  margin: 13px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.scene-next {
  padding: clamp(58px, 5vw, 86px) max(clamp(24px, 3.75vw, 96px), calc((100vw - 1680px) / 2));
  color: #fff;
  background: #010f28;
}

.scene-next > p {
  margin: 0;
  color: rgba(255, 255, 255, 0.4);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.13em;
}

.scene-next > a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  margin-top: 18px;
}

.scene-next span {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(56px, 6.4vw, 118px);
  letter-spacing: -0.07em;
}

@media (max-width: 900px) {
  .scene-hero,
  .scene-hero-inner {
    min-height: 88svh;
  }

  .scene-hero-inner {
    width: calc(100% - 40px);
    padding-top: 116px;
    padding-bottom: 34px;
  }

  .scene-hero h1 {
    font-size: clamp(82px, 22vw, 122px);
  }

  .scene-hero-footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
  }

  .scene-switcher,
  .scene-story,
  .scene-products,
  .scene-outfits {
    width: calc(100% - 40px);
  }

  .scene-switcher a {
    grid-template-columns: 1fr;
    gap: 6px;
    min-height: 76px;
    padding: 14px;
  }

  .scene-switcher small {
    display: none;
  }

  .scene-switcher span {
    font-size: 15px;
  }

  .scene-story {
    grid-template-columns: 1fr;
    gap: 42px;
  }

  .scene-story-heading h2 {
    font-size: clamp(48px, 14vw, 72px);
  }

  .scene-coupon {
    align-items: flex-start;
    flex-direction: column;
    gap: 32px;
    padding: 58px 20px;
  }

  .coupon-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .scene-products > header,
  .scene-outfits > header {
    align-items: flex-start;
    flex-direction: column;
    gap: 20px;
  }

  .scene-product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 44px 16px;
  }

  .outfit-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .scene-story-copy > p {
    font-size: 14px;
  }

  .scene-principles article {
    grid-template-columns: 34px 1fr;
  }

  .scene-principles p {
    grid-column: 2;
  }

  .scene-product-grid {
    grid-template-columns: 1fr;
  }

  .coupon-actions button {
    width: 100%;
    justify-content: space-between;
  }

  .scene-next > a {
    align-items: flex-start;
  }

  .scene-next span {
    font-size: clamp(48px, 16vw, 72px);
  }
}

/* Typography and contrast normalization */
.scene-page {
  --muted: var(--text-secondary);
}

.scene-breadcrumb,
.scene-hero-inner > p,
.scene-hero-footer span,
.scene-story-heading > p,
.section-kicker,
.scene-coupon > div > p,
.scene-principles span,
.scene-switcher small,
.outfit-grid article > div > p:first-child,
.outfit-cover > span,
.scene-next > p,
.scene-products > header > a {
  font-size: var(--type-caption);
}

.scene-breadcrumb,
.scene-hero-inner > p,
.scene-hero-footer span,
.scene-coupon > div > p,
.outfit-cover > span,
.scene-next > p {
  color: var(--text-on-dark-secondary);
}

.scene-story-heading > p,
.section-kicker,
.scene-principles span,
.scene-products > header > a {
  color: var(--text-secondary);
}

.scene-story-heading > p,
.section-kicker,
.scene-products > header > a {
  color: var(--text-secondary);
}

.scene-hero h1 {
  font-size: clamp(90px, 8vw, 160px);
  line-height: 0.94;
}

.scene-hero-footer p {
  color: var(--text-on-dark-secondary);
  font-size: var(--type-body);
}

.scene-story-copy > p {
  color: var(--text-secondary);
  font-size: var(--type-body-lg);
  line-height: 1.85;
}

.scene-principles span {
  color: var(--text-accent-readable);
}

.scene-switcher a {
  color: var(--text-secondary);
}

.scene-switcher a.active {
  color: #fff;
}

.scene-switcher small {
  color: var(--text-accent-readable);
}

.scene-switcher a.active small {
  color: var(--orange);
}

.outfit-grid article > div > p:first-child {
  color: var(--text-accent-readable);
}

.scene-principles h3 {
  font-size: 22px;
}

.scene-principles p {
  color: var(--text-secondary);
  font-size: var(--type-compact);
}

.scene-coupon > div > span {
  color: var(--text-on-dark-secondary);
  font-size: 14px;
}

.coupon-actions button {
  font-size: 14px;
}

.coupon-actions a,
.outfit-grid article > div > p:last-child,
.scene-outfits > header > span {
  font-size: var(--type-caption);
}

.coupon-actions a {
  color: var(--text-on-dark-secondary);
}

.outfit-grid article > div > p:last-child,
.scene-outfits > header > span {
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.75;
}

.scene-products h2,
.scene-outfits h2 {
  font-size: clamp(48px, 3.8vw, 76px);
}

.outfit-cover > span {
  font-size: var(--type-caption);
}

.scene-next span {
  font-size: clamp(56px, 5.5vw, 100px);
}

@media (max-width: 900px) {
  .scene-hero h1 {
    font-size: clamp(78px, 20vw, 118px);
  }

  .scene-story-heading h2 {
    font-size: clamp(42px, 11vw, 60px);
  }

  .scene-products h2,
  .scene-outfits h2 {
    font-size: clamp(40px, 10vw, 56px);
  }

  .scene-next span {
    font-size: clamp(44px, 13vw, 64px);
  }
}
</style>
