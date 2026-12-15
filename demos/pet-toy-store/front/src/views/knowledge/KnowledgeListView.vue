<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowUpRight, BookOpenText, Check, Clock3, Leaf, Sparkles, X } from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { getArticles } from '@/api/content/articles'
import { showToast } from '@/composables/useToast'
import heroImage from '@/assets/images/hero-pets-toys.webp'
import carrotImage from '@/assets/images/products/carrot.webp'
import ropeImage from '@/assets/images/products/rope.webp'
import fishImage from '@/assets/images/products/fish.webp'
import duckImage from '@/assets/images/products/duck.webp'
import dinoImage from '@/assets/images/products/dino.webp'
import flowerImage from '@/assets/images/products/flower.webp'

const activeCategory = ref('全部')
const route = useRoute()
const router = useRouter()

const posts = ref([])
const loading = ref(false)
const selectedPost = ref(null)

const categories = computed(() => [
  '全部',
  ...new Set(posts.value.map((post) => post.category)),
])

const legacyPosts = [
  {
    id: 'chew-strength',
    category: '玩具安全',
    title: '“耐咬”不是越硬越好，先看它的咬合习惯',
    excerpt:
      '同一只狗在不同情绪和换牙阶段，对玩具硬度的需求也不同。判断耐咬，要从材质、结构和玩耍方式一起看。',
    author: '毛球研究所编辑部',
    date: '2026-11-28',
    readTime: '4 分钟',
    image: carrotImage,
    featured: true,
    body: [
      '“耐咬”经常被当成一个绝对等级，但宠物玩具并不存在适用于所有犬猫的统一答案。体型大的宠物不一定喜欢硬质玩具，小型犬也可能快速咬穿轻薄面料。',
      '更可靠的做法是先观察三件事：它会不会长时间反复啃咬、是否喜欢拉扯、无人看管时是否仍会持续咬玩具。轻咬型宠物更适合柔软结构和细密缝线，强咬型则需要更厚的织物和加固边缘。',
      '玩具出现裂口、填充外露、发声组件松动时，应立即停止使用。任何“耐咬”描述都不等于不可破坏。',
    ],
    tips: [
      '根据实际啃咬表现更换玩具',
      '互动玩具不建议长时间无人看管',
      '破损后及时停用，不自行缝补硬质小件',
    ],
  },
  {
    id: 'wash-plush',
    category: '清洁保养',
    title: '毛绒玩具怎么洗，才不会越洗越硬',
    excerpt: '填充、发声结构和表面材质决定清洗方式，清洗前先做局部测试，比直接丢进洗衣机更稳妥。',
    author: '毛球研究所护理组',
    date: '2026-11-21',
    readTime: '5 分钟',
    image: ropeImage,
    body: [
      '毛绒玩具变硬，通常与水温过高、洗涤剂残留和暴晒有关。短纤维面料在反复揉搓后容易结块，内部填充也可能因为脱水方式不当而失去回弹。',
      '能拆卸外套的玩具优先单独清洗外套；带发声盒、电子元件或硬质配件的玩具，只适合表面擦拭。清洗后用干毛巾按压吸水，再放在通风处自然晾干。',
      '如果玩具已经出现明显脱线、填充外露或结构变形，不建议为了继续使用而反复清洗。',
    ],
    tips: ['先看洗护标签和结构', '使用温和洗涤剂，避免漂白', '自然晾干，避免暴晒和高温烘干'],
  },
  {
    id: 'first-toys',
    category: '新手陪伴',
    title: '第一次带幼宠回家，先准备哪三种玩具',
    excerpt: '不需要一次买齐。安全感、探索欲和磨牙需求，可以分阶段慢慢找到答案。',
    author: '毛球研究所编辑部',
    date: '2026-11-12',
    readTime: '3 分钟',
    image: heroImage,
    body: [
      '刚换环境时，宠物最需要的是可预期的安全感。先准备一件触感柔软、气味容易熟悉的陪伴玩具，比摆满整张垫子更有效。',
      '第二件可以选择声音轻、容易拨动的探索玩具。它帮助宠物在短时间互动中建立兴趣，也方便主人观察它更喜欢追逐、嗅闻还是啃咬。',
      '第三件再根据年龄和换牙情况选择磨牙玩具。幼宠的破坏力与咀嚼习惯还在变化，材质应从小块可啃结构开始。',
    ],
    tips: ['一次只提供 1–2 件', '观察真实偏好后再补玩具', '轮换比堆叠更容易保持新鲜感'],
  },
  {
    id: 'cat-play',
    category: '相处方式',
    title: '猫咪玩两分钟就走？可能不是不喜欢',
    excerpt: '猫的捕猎互动通常短而集中。跟着它的节奏结束游戏，比强行延长更有用。',
    author: '毛球研究所行为观察组',
    date: '2026-11-08',
    readTime: '4 分钟',
    image: fishImage,
    body: [
      '猫咪对快速移动、突然停住和细小声响更敏感。玩具被持续快速晃动时，它可能很快失去兴趣，因为目标看起来不再像值得追踪的猎物。',
      '把一次互动拆成几个短回合，在它扑到玩具后停顿几秒，再让玩具缓慢离开。结束前让猫咪成功抓到一次，会比直接在它最兴奋时收走更容易接受。',
      '如果猫咪对某件玩具持续回避，先检查声音、材质和尺寸，而不是立即增加玩具数量。',
    ],
    tips: ['每次互动保持短而完整', '让玩具短暂停顿，模拟猎物', '结束时保留一次成功捕获'],
  },
  {
    id: 'puzzle-play',
    category: '玩法探索',
    title: '嗅闻和寻找，也能让玩具变得更有意思',
    excerpt: '把零食藏进安全的嗅闻玩具，能给日常玩耍增加专注和探索，而不是一味追求运动量。',
    author: '毛球研究所编辑部',
    date: '2026-11-03',
    readTime: '4 分钟',
    image: duckImage,
    body: [
      '嗅闻和寻找属于低强度但高专注的互动方式。对不能长时间奔跑、刚吃过饭或情绪容易兴奋的宠物，这类玩法更容易慢下来。',
      '先从容易找到的位置开始，把零食分成小份藏进玩具缝隙，再慢慢增加寻找难度。材质必须可清洁，不能有容易脱落的装饰件。',
      '如果宠物开始拆咬嗅闻玩具，就及时结束游戏，改为有人看管的互动玩具。',
    ],
    tips: ['选择可清洁的安全结构', '从简单难度开始', '出现拆咬时及时停止'],
  },
  {
    id: 'rabbit-chew',
    category: '玩具安全',
    title: '兔子需要磨牙，但不等于什么木头都能咬',
    excerpt: '天然材质也要看处理方式和结构，染色、尖锐边缘和细小连接件都需要排除。',
    author: '毛球研究所选品组',
    date: '2026-10-26',
    readTime: '5 分钟',
    image: dinoImage,
    body: [
      '兔子的磨牙需求来自牙齿持续生长。提供可啃咬结构能帮助消耗注意力，但材质安全和处理方式更重要。',
      '木材应来自来源清楚、无漆无蜡的材料，表面不能有明显尖刺。棉绳结构要观察是否容易被大量吞咽，出现松散线头时应更换。',
      '磨牙玩具不能替代足够的干草。若宠物出现进食减少、流涎或牙齿异常，应及时咨询专业兽医。',
    ],
    tips: ['等级优先看材质来源', '排除染色和尖锐边缘', '持续观察线头和啃咬碎屑'],
  },
  {
    id: 'birds',
    category: '相处方式',
    title: '给小鸟选玩具，轻巧和安全同样重要',
    excerpt: '抓握、拨动和啃咬是鸟类常见的探索方式，玩具尺寸要与脚部和喙部匹配。',
    author: '毛球研究所选品组',
    date: '2026-10-18',
    readTime: '3 分钟',
    image: flowerImage,
    body: [
      '鸟类对颜色和移动很敏感，但玩具的安全性首先取决于尺寸和固定方式。过重的结构可能难以抓握，细小连接件则存在误吞风险。',
      '天然木珠、棉绳和轻巧的纸制结构可以作为探索组合，日常需要检查铃铛、挂钩和绳结是否松动。',
      '新玩具先放在活动区域边缘，让鸟自己靠近。不要因为担心它不玩而频繁更换，新的气味和结构也需要适应时间。',
    ],
    tips: ['尺寸匹配脚部和喙部', '每次使用前检查连接件', '留出适应新玩具的时间'],
  },
]

const filteredPosts = computed(() => {
  if (activeCategory.value === '全部') return posts.value
  return posts.value.filter((post) => post.category === activeCategory.value)
})

const featuredPost = computed(
  () => posts.value.find((post) => post.featured) || posts.value[0],
)

async function loadArticles() {
  loading.value = true
  try {
    const records = await getArticles()
    posts.value = (records || []).map((article) => {
      const visual = legacyPosts.find((item) => item.title === article.title)
      return {
        id: article.id,
        category: article.categoryName,
        title: article.title,
        excerpt: article.excerpt,
        author: article.authorName,
        date: String(article.createdAt || '').slice(0, 10),
        readTime: article.readTime,
        image: article.imageUrl || visual?.image || heroImage,
        featured: Boolean(article.featured),
        body: article.body || [],
        tips: article.tips || [],
      }
    })
  } catch (error) {
    posts.value = []
    showToast(error?.message || '知识文章加载失败')
  } finally {
    loading.value = false
  }
}

function openPost(post) {
  selectedPost.value = post
}

function closePost() {
  selectedPost.value = null
  if (route.query.article) {
    router.replace({ name: 'knowledge' })
  }
}

function syncPostFromQuery() {
  const requestedId = String(route.query.article || '')
  selectedPost.value = requestedId
    ? posts.value.find((post) => String(post.id) === requestedId) || null
    : null
}

function handleArticleEscape(event) {
  if (event.key === 'Escape' && selectedPost.value) closePost()
}

watch(() => route.query.article, syncPostFromQuery)
watch(selectedPost, (post) => {
  document.documentElement.classList.toggle('article-drawer-lock', Boolean(post))
  document.body.classList.toggle('article-drawer-lock', Boolean(post))
})

onMounted(async () => {
  await loadArticles()
  syncPostFromQuery()
  document.addEventListener('keydown', handleArticleEscape)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleArticleEscape)
  document.documentElement.classList.remove('article-drawer-lock')
  document.body.classList.remove('article-drawer-lock')
})

const careNotes = [
  {
    icon: Leaf,
    title: '材质先于造型',
    text: '能接触口腔的材料，需要来源清楚、无尖锐边缘、易清洁。',
  },
  {
    icon: Check,
    title: '玩法定于习惯',
    text: '巡回、嗅闻、磨牙和陪伴，需要不同的结构与互动方式。',
  },
  {
    icon: Sparkles,
    title: '轮换胜过堆叠',
    text: '一次提供少量玩具，定期轮换，更容易保持兴趣和观察偏好。',
  },
]
</script>

<template>
  <div class="knowledge-page">
    <AppHeader />
    <main>
      <section class="knowledge-hero">
        <div class="knowledge-hero-copy">
          <p class="eyebrow">THE MAOQIU JOURNAL</p>
          <h1>养宠这件小事，<br />多懂一点。</h1>
          <p>
            从材质、清洁到玩耍习惯，我们记录那些会影响玩具选择的小问题。不是替你下结论，而是帮你更容易看懂它的真实反应。
          </p>
          <div class="hero-meta">
            <span><BookOpenText :size="16" aria-hidden="true" />{{ posts.length }} 篇编辑手记</span>
            <span><Clock3 :size="16" aria-hidden="true" />持续更新</span>
          </div>
        </div>
        <button
          v-if="featuredPost"
          class="featured-story"
          type="button"
          @click="openPost(featuredPost)"
        >
          <img :src="featuredPost.image" :alt="featuredPost.title" />
          <span class="featured-label">本周重点</span>
          <span class="featured-copy">
            <small>{{ featuredPost.category }} · {{ featuredPost.readTime }}</small>
            <strong>{{ featuredPost.title }}</strong>
            <span>阅读全文 <ArrowUpRight :size="16" aria-hidden="true" /></span>
          </span>
        </button>
      </section>

      <section class="journal-section">
        <div class="section-shell">
          <header class="journal-head">
            <div>
              <p>READ BY TOPIC</p>
              <h2>按你关心的问题找。</h2>
            </div>
            <div class="category-tabs" role="tablist" aria-label="知识分类">
              <button
                v-for="category in categories"
                :key="category"
                type="button"
                :class="{ active: activeCategory === category }"
                @click="activeCategory = category"
              >
                {{ category }}
              </button>
            </div>
          </header>

          <div v-if="filteredPosts.length" class="post-grid">
            <button
              v-for="post in filteredPosts"
              :key="post.id"
              class="post-card"
              type="button"
              @click="openPost(post)"
            >
              <div class="post-image">
                <img :src="post.image" :alt="post.title" loading="lazy" />
                <span>{{ post.category }}</span>
              </div>
              <div class="post-copy">
                <small>{{ post.date }} · {{ post.readTime }}</small>
                <h3>{{ post.title }}</h3>
                <p>{{ post.excerpt }}</p>
                <span class="post-link"
                  >阅读这篇 <ArrowUpRight :size="15" aria-hidden="true"
                /></span>
              </div>
            </button>
          </div>
          <div v-else class="knowledge-empty">
            {{ loading ? '正在读取知识文章…' : '当前分类暂无文章。' }}
          </div>
        </div>
      </section>

      <section class="care-notes">
        <div class="section-shell care-grid">
          <div class="care-heading">
            <p>THREE SMALL RULES</p>
            <h2>先看这三件事，<br />再决定买不买。</h2>
          </div>
          <article v-for="note in careNotes" :key="note.title">
            <span><component :is="note.icon" :size="23" aria-hidden="true" /></span>
            <h3>{{ note.title }}</h3>
            <p>{{ note.text }}</p>
          </article>
        </div>
      </section>

      <section class="knowledge-cta">
        <div class="section-shell">
          <p>FROM READING TO CHOOSING</p>
          <h2>读懂它之后，<br />再去挑一件合适的。</h2>
          <RouterLink to="/products"
            >发现适配玩具 <ArrowUpRight :size="17" aria-hidden="true"
          /></RouterLink>
        </div>
      </section>
    </main>

    <Transition name="aw-drawer">
      <div v-if="selectedPost" class="aw-drawer-layer">
        <button
          class="aw-backdrop"
          type="button"
          aria-label="关闭文章"
          @click="closePost"
        ></button>
        <aside class="article-panel" aria-label="知识文章">
          <header class="article-header">
            <button
              class="article-close"
              type="button"
              aria-label="关闭文章"
              @click="closePost"
            >
              <X :size="20" />
            </button>
            <span>{{ selectedPost.category }}</span>
            <h2>{{ selectedPost.title }}</h2>
            <div>
              <span>{{ selectedPost.author }}</span>
              <span>{{ selectedPost.date }}</span>
              <span>{{ selectedPost.readTime }}</span>
            </div>
          </header>
          <div class="article-body">
            <img :src="selectedPost.image" :alt="selectedPost.title" />
            <p v-for="paragraph in selectedPost.body" :key="paragraph">{{ paragraph }}</p>
            <div class="article-tips">
              <strong>记住这几点</strong>
              <p v-for="tip in selectedPost.tips" :key="tip">
                <Check :size="15" aria-hidden="true" />
                {{ tip }}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.knowledge-page {
  background: var(--canvas);
  min-height: 100vh;
}

.knowledge-hero {
  align-items: center;
  display: grid;
  gap: clamp(48px, 7vw, 150px);
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  margin: 0 auto;
  max-width: var(--content-max);
  min-height: calc(100svh - 86px);
  padding: clamp(54px, 6vw, 108px) var(--page-gutter);
}

.eyebrow {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 4px;
  margin: 0 0 18px;
}

.knowledge-hero h1 {
  font-size: clamp(64px, 4.6vw, 112px);
  letter-spacing: clamp(-8px, -0.4vw, -4px);
  line-height: 1.18;
  margin: 0;
}

.knowledge-hero-copy > p:not(.eyebrow) {
  color: var(--muted-ink);
  font-size: clamp(15px, 0.95vw, 20px);
  line-height: 1.85;
  margin: 30px 0 0;
  max-width: 700px;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 28px;
}

.hero-meta span {
  align-items: center;
  color: var(--muted-ink);
  display: inline-flex;
  font-size: 11px;
  gap: 6px;
}

.featured-story {
  background: var(--ink);
  border: 0;
  border-radius: 28px 28px 112px 28px;
  color: #fff;
  cursor: pointer;
  min-height: min(70vh, 780px);
  overflow: hidden;
  padding: 0;
  position: relative;
  text-align: left;
  transform: rotate(1deg);
}

.featured-story > img {
  height: 100%;
  inset: 0;
  object-fit: cover;
  position: absolute;
  width: 100%;
}

.featured-story::after {
  background: linear-gradient(0deg, rgba(22, 37, 47, 0.92), rgba(22, 37, 47, 0.12) 69%);
  content: '';
  inset: 0;
  position: absolute;
}

.featured-label {
  background: var(--sun);
  border-radius: 999px;
  color: var(--ink);
  font-size: 11px;
  font-weight: 900;
  left: 24px;
  padding: 8px 12px;
  position: absolute;
  top: 24px;
  z-index: 1;
}

.featured-copy {
  bottom: 32px;
  display: block;
  left: 32px;
  position: absolute;
  right: 32px;
  z-index: 1;
}

.featured-copy small {
  color: var(--sun);
  display: block;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1.2px;
}

.featured-copy strong {
  display: block;
  font-size: clamp(30px, 2.5vw, 50px);
  letter-spacing: -2px;
  line-height: 1.25;
  margin-top: 13px;
}

.featured-copy > span {
  align-items: center;
  display: flex;
  font-size: 11px;
  font-weight: 900;
  gap: 5px;
  margin-top: 20px;
}

.journal-section {
  background: #fffdf8;
  padding-block: clamp(80px, 7vw, 126px);
}

.section-shell {
  margin: 0 auto;
  max-width: var(--content-max);
  padding-inline: var(--page-gutter);
}

.journal-head {
  align-items: end;
  display: flex;
  gap: 40px;
  justify-content: space-between;
}

.journal-head p,
.care-heading p,
.knowledge-cta p {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 3px;
  margin: 0 0 12px;
}

.journal-head h2,
.care-heading h2 {
  font-size: clamp(42px, 3.3vw, 74px);
  letter-spacing: -3.5px;
  line-height: 1.18;
  margin: 0;
}

.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.category-tabs button {
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted-ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  font-weight: 800;
  min-height: 38px;
  padding: 0 13px;
}

.category-tabs button.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.post-grid {
  display: grid;
  gap: 22px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 42px;
}

.knowledge-empty {
  color: var(--muted-ink);
  font-size: 13px;
  padding: 54px 0;
  text-align: center;
}

.post-card {
  background: transparent;
  border: 0;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0;
  text-align: left;
}

.post-image {
  aspect-ratio: 4 / 3;
  border-radius: 18px;
  overflow: hidden;
  position: relative;
  width: 100%;
}

.post-image img {
  height: 100%;
  object-fit: cover;
  transition: transform 240ms ease;
  width: 100%;
}

.post-card:hover .post-image img {
  transform: scale(1.025);
}

.post-image span {
  background: var(--sun);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 900;
  left: 13px;
  padding: 7px 10px;
  position: absolute;
  top: 13px;
}

.post-copy {
  padding: 18px 3px 0;
}

.post-copy small {
  color: var(--muted-ink);
  font-size: 11px;
}

.post-copy h3 {
  font-size: clamp(21px, 1.55vw, 32px);
  letter-spacing: -1px;
  line-height: 1.38;
  margin: 11px 0;
}

.post-copy p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.7;
  margin: 0;
}

.post-link {
  align-items: center;
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 5px;
  margin-top: 18px;
}

.care-notes {
  background: var(--ink);
  color: #fff;
  padding-block: clamp(78px, 7vw, 122px);
}

.care-grid {
  align-items: stretch;
  display: grid;
  gap: 1px;
  grid-template-columns: 1.1fr repeat(3, 0.8fr);
}

.care-heading {
  padding-right: clamp(30px, 5vw, 90px);
}

.care-heading p {
  color: var(--sun);
}

.care-heading h2 {
  font-size: clamp(38px, 3vw, 64px);
}

.care-grid article {
  border-left: 1px solid rgba(255, 255, 255, 0.14);
  padding: 10px clamp(22px, 2.2vw, 42px);
}

.care-grid article > span {
  align-items: center;
  background: rgba(255, 255, 255, 0.09);
  border-radius: 50%;
  color: var(--sun);
  display: flex;
  height: 46px;
  justify-content: center;
  width: 46px;
}

.care-grid article h3 {
  font-size: 20px;
  margin: 28px 0 12px;
}

.care-grid article p {
  color: rgba(255, 255, 255, 0.64);
  font-size: 12px;
  line-height: 1.75;
  margin: 0;
}

.knowledge-cta {
  background: var(--sun);
  padding-block: clamp(70px, 6vw, 108px);
}

.knowledge-cta p {
  color: var(--ink);
}

.knowledge-cta h2 {
  font-size: clamp(48px, 4.6vw, 96px);
  letter-spacing: -4px;
  line-height: 1.16;
  margin: 0;
}

.knowledge-cta a {
  align-items: center;
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  display: inline-flex;
  font-size: 12px;
  font-weight: 900;
  gap: 7px;
  margin-top: 28px;
  padding: 14px 17px;
  text-decoration: none;
}

.article-panel {
  background: #fffdf8;
  height: 100%;
  max-width: 760px;
  overflow-y: auto;
  position: absolute;
  right: 0;
  top: 0;
  width: min(96vw, 760px);
}

.article-header {
  background: var(--ink);
  color: #fff;
  padding: clamp(44px, 5vw, 72px) clamp(26px, 5vw, 68px) 42px;
  position: relative;
}

.article-close {
  align-items: center;
  background: rgba(255, 255, 255, 0.12);
  border: 0;
  border-radius: 50%;
  color: #fff;
  cursor: pointer;
  display: flex;
  height: 40px;
  justify-content: center;
  position: absolute;
  right: 24px;
  top: 24px;
  width: 40px;
}

.article-header > span {
  color: var(--sun);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
}

.article-header h2 {
  font-size: clamp(34px, 3.4vw, 58px);
  letter-spacing: -2.2px;
  line-height: 1.25;
  margin: 16px 0 22px;
}

.article-header > div {
  color: rgba(255, 255, 255, 0.72);
  display: flex;
  flex-wrap: wrap;
  font-size: 11px;
  gap: 16px;
}

.article-body {
  padding: clamp(24px, 4vw, 52px);
}

.article-body > img {
  aspect-ratio: 16 / 9;
  border-radius: 16px;
  object-fit: cover;
  width: 100%;
}

.article-body > p {
  font-size: 16px;
  line-height: 1.95;
  margin: 28px 0 0;
}

.article-tips {
  background: var(--canvas);
  border-radius: 14px;
  margin-top: 34px;
  padding: 22px;
}

.article-tips > strong {
  display: block;
  font-size: 15px;
  margin-bottom: 14px;
}

.article-tips p {
  align-items: flex-start;
  color: var(--muted-ink);
  display: flex;
  font-size: 12px;
  gap: 8px;
  line-height: 1.6;
  margin: 8px 0 0;
}

.article-tips svg {
  color: #2f6f67;
  flex-shrink: 0;
  margin-top: 1px;
}

@media (max-width: 1100px) {
  .knowledge-hero {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .featured-story {
    min-height: 560px;
  }

  .post-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .care-grid {
    grid-template-columns: 1fr 1fr;
  }

  .care-heading {
    grid-column: 1 / -1;
    padding-bottom: 30px;
  }

  .care-grid article {
    border-left: 0;
    border-top: 1px solid rgba(255, 255, 255, 0.14);
  }
}

@media (max-width: 680px) {
  .knowledge-hero {
    gap: 40px;
    padding-block: 46px 64px;
  }

  .knowledge-hero h1 {
    font-size: 46px;
    letter-spacing: -3px;
    line-height: 1.2;
  }

  .featured-story {
    border-radius: 22px 22px 76px 22px;
    min-height: 460px;
  }

  .journal-head {
    align-items: flex-start;
    flex-direction: column;
  }

  .category-tabs {
    flex-wrap: nowrap;
    justify-content: flex-start;
    max-width: calc(100vw - 40px);
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .category-tabs button {
    flex-shrink: 0;
  }

  .post-grid,
  .care-grid {
    grid-template-columns: 1fr;
  }

  .care-heading {
    grid-column: auto;
  }

  .article-panel {
    max-width: none;
    width: 100%;
  }
}
</style>
