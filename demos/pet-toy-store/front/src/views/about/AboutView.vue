<script setup>
import { onMounted, ref } from 'vue'
import {
  ArrowUpRight,
  HeartHandshake,
  MapPin,
  PackageCheck,
  Ruler,
  ShieldCheck,
  Store,
  Truck,
} from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { getStoreInfo } from '@/api/content/store'
import heroImage from '@/assets/images/hero-pets-toys.webp'
import storyCatImage from '@/assets/images/story-cat-fish.webp'
import dinoImage from '@/assets/images/products/dino.webp'
import carrotImage from '@/assets/images/products/carrot.webp'

const principles = [
  {
    icon: Ruler,
    title: '先看合不合适',
    text: '体型、年龄、咬合力和玩法，比“看起来很可爱”更重要。每个商品都标记适用宠物与互动方式。',
  },
  {
    icon: ShieldCheck,
    title: '安全材料是底线',
    text: '关注面料、填充、缝线和可拆卸小件。出现破损、松动或缺件时，及时停止使用。',
  },
  {
    icon: HeartHandshake,
    title: '陪它玩得久一点',
    text: '合适的玩具会让陪伴多一点，盲目购买少一点。我们更在意它愿不愿意反复玩。',
  },
]

const selectionSteps = [
  {
    index: '01',
    title: '先从宠物档案开始',
    text: '记录类型、体型、年龄和咀嚼强度，让推荐有可以解释的依据。',
    image: carrotImage,
  },
  {
    index: '02',
    title: '再看材质与互动方式',
    text: '陪伴、巡回、嗅闻和磨牙，每种玩法都对应不同结构与安全边界。',
    image: dinoImage,
  },
  {
    index: '03',
    title: '最后比较评价与服务',
    text: '参考真实评价、可售状态和售后说明，再决定要不要把它带回家。',
    image: storyCatImage,
  },
]

const storeDetails = ref([
  { icon: MapPin, label: '固定自提门店', value: '正在读取门店地址' },
  { icon: Store, label: '营业时间', value: '正在读取营业时间' },
  { icon: PackageCheck, label: '自提方式', value: '备货完成后凭 6 位数字码领取' },
  { icon: Truck, label: '配送方式', value: '支持快递配送，物流进度手工更新' },
])

onMounted(async () => {
  try {
    const store = await getStoreInfo()
    storeDetails.value = [
      { icon: MapPin, label: '固定自提门店', value: store.addressText },
      { icon: Store, label: '营业时间', value: store.businessHours },
      {
        icon: PackageCheck,
        label: '自提方式',
        value: store.pickupNotice || '备货完成后凭 6 位数字码领取',
      },
      { icon: Truck, label: '配送方式', value: '支持快递配送，物流进度手工更新' },
    ]
  } catch {
    storeDetails.value = storeDetails.value.map((item) =>
      item.label === '固定自提门店' || item.label === '营业时间'
        ? { ...item, value: '请以结算页展示为准' }
        : item,
    )
  }
})
</script>

<template>
  <div class="about-page">
    <AppHeader />
    <main>
      <section class="about-hero">
        <div class="about-copy">
          <p class="eyebrow">ABOUT MAOQIU LAB</p>
          <h1>先把“适合”<br />放在“可爱”前面。</h1>
          <p class="lead">
            毛球研究所是一个为猫、狗、仓鼠、兔和鸟类挑选安全玩具的小店。我们记录材质、尺寸、咬合强度和玩法，让挑玩具这件事少一点猜测。
          </p>
          <div class="hero-actions">
            <RouterLink to="/products"
              >去发现好物 <ArrowUpRight :size="17" aria-hidden="true"
            /></RouterLink>
            <a href="#our-story">先看看我们怎么选 →</a>
          </div>
        </div>

        <div class="hero-collage">
          <figure class="hero-photo">
            <img :src="heroImage" alt="柯基、猫咪与毛球研究所的宠物玩具" />
          </figure>
          <figure class="story-photo">
            <img :src="storyCatImage" alt="猫咪正在拨弄蓝色小鱼玩具" />
          </figure>
          <div class="hero-note">
            <HeartHandshake :size="23" aria-hidden="true" />
            <span>先懂它<br />再挑玩具</span>
          </div>
        </div>
      </section>

      <section id="our-story" class="manifesto">
        <div class="section-shell manifesto-grid">
          <p>WHY WE STARTED</p>
          <blockquote>玩具不该只是堆满家里的装饰，而是能接住它真实习惯的伙伴。</blockquote>
          <div>
            <p>
              很多“买回家却不玩”的情况，并不是宠物挑剔，而是尺寸、触感、声音或互动方式和它不匹配。
            </p>
            <p>
              所以我们把商品信息拆分得更具体，也把选品逻辑写得更清楚。你可以从宠物档案出发，找到更接近它日常反应的那一件。
            </p>
          </div>
        </div>
      </section>

      <section class="principles-section">
        <div class="section-shell">
          <header>
            <p>WHAT WE CARE ABOUT</p>
            <h2>我们把注意力放在<br />真正影响体验的地方。</h2>
          </header>
          <div class="principle-grid">
            <article v-for="principle in principles" :key="principle.title">
              <span><component :is="principle.icon" :size="27" aria-hidden="true" /></span>
              <h3>{{ principle.title }}</h3>
              <p>{{ principle.text }}</p>
            </article>
          </div>
        </div>
      </section>

      <section class="selection-section">
        <div class="section-shell">
          <header class="selection-head">
            <div>
              <p>HOW WE CHOOSE</p>
              <h2>三步找到<br />更适合的玩具。</h2>
            </div>
            <p>我们不追求把所有玩具一次带回家，而是让每一次选择都有理由、有比较，也有方法。</p>
          </header>
          <div class="selection-list">
            <article v-for="step in selectionSteps" :key="step.index">
              <span class="step-index">{{ step.index }}</span>
              <div class="step-copy">
                <h3>{{ step.title }}</h3>
                <p>{{ step.text }}</p>
              </div>
              <img :src="step.image" :alt="step.title" />
            </article>
          </div>
        </div>
      </section>

      <section class="store-section">
        <div class="section-shell store-grid">
          <div class="store-copy">
            <p>VISIT & PICKUP</p>
            <h2>固定门店，<br />也保留一次见面的机会。</h2>
            <p>
              下单时可以选择快递配送或门店自提。自提订单备货完成后会生成一次性数字码，到店核验后订单完成。
            </p>
            <RouterLink to="/products">查看支持自提的商品 →</RouterLink>
          </div>
          <div class="store-card">
            <span class="store-mark"><Store :size="30" aria-hidden="true" /></span>
            <h3>毛球研究所 · 徐汇店</h3>
            <div class="store-details">
              <div v-for="detail in storeDetails" :key="detail.label">
                <component :is="detail.icon" :size="17" aria-hidden="true" />
                <span>
                  <small>{{ detail.label }}</small>
                  <strong>{{ detail.value }}</strong>
                </span>
              </div>
            </div>
            <small class="store-tip">下单时的门店信息会保留，后续调整不影响历史订单。</small>
          </div>
        </div>
      </section>

      <section class="about-closing">
        <div class="section-shell closing-grid">
          <div>
            <p>ONE GOOD TOY AT A TIME</p>
            <h2>从它的习惯开始，<br />找到真正会被玩的那一件。</h2>
          </div>
          <RouterLink to="/products">
            开始挑选
            <ArrowUpRight :size="18" aria-hidden="true" />
          </RouterLink>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.about-page {
  background: var(--canvas);
  min-height: 100vh;
}

.about-hero {
  align-items: center;
  display: grid;
  gap: clamp(48px, 7vw, 150px);
  grid-template-columns: minmax(0, 0.96fr) minmax(0, 1.04fr);
  margin: 0 auto;
  max-width: var(--content-max);
  min-height: calc(100svh - 86px);
  padding: clamp(54px, 6vw, 108px) var(--page-gutter);
}

.eyebrow,
.manifesto-grid > p,
.principles-section header p,
.selection-head p,
.store-copy > p,
.about-closing p {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 3px;
  margin: 0 0 17px;
}

.about-copy h1 {
  font-size: clamp(58px, 4.8vw, 112px);
  letter-spacing: clamp(-7px, -0.34vw, -3px);
  line-height: 1.12;
  margin: 0;
}

.lead {
  color: var(--muted-ink);
  font-size: clamp(16px, 1vw, 21px);
  font-weight: 600;
  line-height: 1.85;
  margin: 32px 0 0;
  max-width: 780px;
}

.hero-actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  margin-top: 32px;
}

.hero-actions a:first-child {
  align-items: center;
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  display: inline-flex;
  font-size: 12px;
  font-weight: 900;
  gap: 7px;
  padding: 15px 18px;
  text-decoration: none;
}

.hero-actions a:last-child {
  border-bottom: 1px solid var(--ink);
  color: var(--ink);
  font-size: 12px;
  font-weight: 900;
  padding-bottom: 4px;
  text-decoration: none;
}

.hero-collage {
  height: min(70vh, 800px);
  min-height: 580px;
  position: relative;
}

.hero-collage figure {
  margin: 0;
  overflow: hidden;
  position: absolute;
}

.hero-photo {
  border-radius: 54% 46% 12% 12% / 27% 25% 9% 10%;
  box-shadow: 0 30px 70px rgba(37, 54, 69, 0.18);
  height: 88%;
  right: 0;
  top: 1%;
  transform: rotate(1.5deg);
  width: 83%;
}

.story-photo {
  border: 8px solid #fffdf8;
  border-radius: 22px 22px 66px 22px;
  bottom: 0;
  box-shadow: 0 22px 48px rgba(37, 54, 69, 0.17);
  height: 37%;
  left: 0;
  transform: rotate(-5deg);
  width: 39%;
}

.hero-collage figure img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.hero-note {
  align-items: center;
  background: var(--sun);
  box-shadow: 0 15px 34px rgba(37, 54, 69, 0.13);
  display: flex;
  font-family: var(--font-display);
  font-size: clamp(17px, 1.2vw, 25px);
  font-weight: 900;
  gap: 10px;
  left: 10%;
  line-height: 1.25;
  padding: 17px 20px;
  position: absolute;
  top: 8%;
  transform: rotate(-3deg);
}

.manifesto {
  background: var(--ink);
  color: #fff;
  padding-block: clamp(76px, 7vw, 120px);
}

.section-shell {
  margin: 0 auto;
  max-width: var(--content-max);
  padding-inline: var(--page-gutter);
}

.manifesto-grid {
  display: grid;
  gap: 30px 60px;
  grid-template-columns: 0.38fr 1.32fr 0.8fr;
}

.manifesto-grid > p {
  color: var(--sun);
}

blockquote {
  font-size: clamp(34px, 2.9vw, 62px);
  font-weight: 900;
  letter-spacing: -2.6px;
  line-height: 1.28;
  margin: 0;
}

.manifesto-grid > div p {
  color: rgba(255, 255, 255, 0.62);
  font-size: 13px;
  line-height: 1.85;
  margin: 0 0 20px;
}

.principles-section {
  background: #fffdf8;
  padding-block: clamp(82px, 7vw, 126px);
}

.principles-section header h2,
.selection-head h2,
.store-copy h2,
.about-closing h2 {
  font-size: clamp(42px, 3.8vw, 84px);
  letter-spacing: -4px;
  line-height: 1.16;
  margin: 0;
}

.principle-grid {
  display: grid;
  gap: 1px;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 44px;
}

.principle-grid article {
  background: var(--canvas);
  min-height: 260px;
  padding: clamp(25px, 2.5vw, 44px);
}

.principle-grid article:first-child {
  border-radius: 18px 0 0 18px;
}

.principle-grid article:last-child {
  border-radius: 0 18px 18px 0;
}

.principle-grid article > span {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  display: flex;
  height: 52px;
  justify-content: center;
  width: 52px;
}

.principle-grid h3 {
  font-size: 24px;
  margin: 28px 0 12px;
}

.principle-grid p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.75;
  margin: 0;
}

.selection-section {
  background: var(--canvas);
  padding-block: clamp(86px, 8vw, 140px);
}

.selection-head {
  align-items: end;
  display: grid;
  gap: 50px;
  grid-template-columns: 1fr 0.55fr;
}

.selection-head > p {
  color: var(--muted-ink);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0;
  line-height: 1.8;
  margin: 0;
}

.selection-list {
  margin-top: 48px;
}

.selection-list article {
  align-items: center;
  border-top: 1px solid var(--line);
  display: grid;
  gap: clamp(20px, 3vw, 50px);
  grid-template-columns: 56px 1fr 220px;
  padding: 25px 0;
}

.selection-list article:last-child {
  border-bottom: 1px solid var(--line);
}

.step-index {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
}

.step-copy h3 {
  font-size: clamp(25px, 2vw, 38px);
  letter-spacing: -1.4px;
  margin: 0;
}

.step-copy p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.7;
  margin: 10px 0 0;
  max-width: 740px;
}

.selection-list img {
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  object-fit: cover;
  width: 100%;
}

.store-section {
  background: #fffdf8;
  padding-block: clamp(82px, 7vw, 126px);
}

.store-grid {
  align-items: center;
  display: grid;
  gap: clamp(48px, 7vw, 140px);
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.82fr);
}

.store-copy > p {
  margin-bottom: 16px;
}

.store-copy > p:nth-of-type(2) {
  color: var(--muted-ink);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0;
  line-height: 1.8;
  margin: 28px 0 0;
  max-width: 690px;
}

.store-copy a {
  border-bottom: 1px solid var(--ink);
  color: var(--ink);
  display: inline-block;
  font-size: 11px;
  font-weight: 900;
  margin-top: 25px;
  padding-bottom: 4px;
  text-decoration: none;
}

.store-card {
  background: var(--ink);
  border-radius: 20px 20px 70px 20px;
  color: #fff;
  padding: clamp(26px, 3vw, 46px);
  transform: rotate(1deg);
}

.store-mark {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  color: var(--ink);
  display: flex;
  height: 62px;
  justify-content: center;
  width: 62px;
}

.store-card h3 {
  font-size: clamp(26px, 2.2vw, 40px);
  letter-spacing: -1.4px;
  margin: 22px 0;
}

.store-details {
  border-bottom: 1px solid rgba(255, 255, 255, 0.13);
  border-top: 1px solid rgba(255, 255, 255, 0.13);
  padding-block: 7px;
}

.store-details > div {
  align-items: flex-start;
  display: flex;
  gap: 11px;
  padding: 11px 0;
}

.store-details svg {
  color: var(--sun);
  flex-shrink: 0;
  margin-top: 2px;
}

.store-details small,
.store-details strong {
  display: block;
}

.store-details small {
  color: rgba(255, 255, 255, 0.68);
  font-size: 11px;
}

.store-details strong {
  font-size: 11px;
  line-height: 1.5;
  margin-top: 3px;
}

.store-tip {
  color: rgba(255, 255, 255, 0.72);
  display: block;
  font-size: 11px;
  line-height: 1.6;
  margin-top: 17px;
}

.about-closing {
  background: var(--sun);
  padding-block: clamp(76px, 7vw, 120px);
}

.closing-grid {
  align-items: end;
  display: flex;
  gap: 40px;
  justify-content: space-between;
}

.about-closing p {
  color: var(--ink);
}

.about-closing h2 {
  max-width: 1040px;
}

.closing-grid > a {
  align-items: center;
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  display: inline-flex;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 900;
  gap: 7px;
  padding: 15px 18px;
  text-decoration: none;
}

@media (max-width: 1100px) {
  .about-hero,
  .store-grid {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .hero-collage {
    min-height: 600px;
  }

  .manifesto-grid {
    grid-template-columns: 1fr;
  }

  .principles-section header,
  .selection-head {
    display: block;
  }

  .selection-head > p {
    margin-top: 22px;
    max-width: 680px;
  }

  .principle-grid {
    grid-template-columns: 1fr;
  }

  .principle-grid article,
  .principle-grid article:first-child,
  .principle-grid article:last-child {
    border-radius: 0;
  }
}

@media (max-width: 680px) {
  .about-hero {
    gap: 42px;
    padding-block: 46px 64px;
  }

  .about-copy h1 {
    font-size: 46px;
    letter-spacing: -3px;
  }

  .hero-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .hero-collage {
    height: 500px;
    min-height: 0;
  }

  .story-photo {
    border-width: 5px;
    width: 47%;
  }

  .hero-note {
    font-size: 17px;
    left: 3%;
    padding: 13px 15px;
  }

  .selection-list article {
    align-items: flex-start;
    grid-template-columns: 38px 1fr;
  }

  .selection-list img {
    grid-column: 2;
  }

  .closing-grid {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
