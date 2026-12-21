<script setup>
import { ref, watch } from 'vue'
import { ArrowLeft, ArrowUpRight, BookOpen } from '@lucide/vue'
import { useRoute } from 'vue-router'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import {
  getConsumerCareArticleDetail,
  listConsumerCareArticles,
} from '@/api/content/care-articles'
import {
  normalizeCareArticle,
  normalizeCareArticleDetail,
} from '@/lib/catalog-presenter'

const route = useRoute()
const pageRoot = ref(null)
const article = ref(null)
const relatedArticles = ref([])
const loading = ref(true)
const loadError = ref('')
let requestSequence = 0
useReveal(pageRoot)

async function loadRelatedArticles(currentArticle) {
  const requests = []
  if (currentArticle.materialIds[0]) {
    requests.push(listConsumerCareArticles({
      pageNum: 1,
      pageSize: 6,
      materialId: currentArticle.materialIds[0] || undefined,
    }))
  }
  if (currentArticle.categoryIds[0]) {
    requests.push(listConsumerCareArticles({
      pageNum: 1,
      pageSize: 6,
      categoryId: currentArticle.categoryIds[0],
    }))
  }
  const settled = await Promise.allSettled(requests)
  const merged = new Map()
  for (const result of settled) {
    if (result.status !== 'fulfilled') continue
    for (const item of result.value?.content || []) {
      const normalized = normalizeCareArticle(item)
      if (normalized.id !== currentArticle.id) merged.set(normalized.id, normalized)
    }
  }
  relatedArticles.value = [...merged.values()].slice(0, 2)
}

async function loadArticle(articleId) {
  const requestId = ++requestSequence
  loading.value = true
  loadError.value = ''
  try {
    const result = await getConsumerCareArticleDetail(articleId)
    const normalized = normalizeCareArticleDetail(result)
    await loadRelatedArticles(normalized)
    if (requestId !== requestSequence) return
    article.value = normalized
  } catch (error) {
    if (requestId !== requestSequence) return
    article.value = null
    relatedArticles.value = []
    loadError.value = error?.message || '文章不存在或尚未发布'
  } finally {
    if (requestId === requestSequence) loading.value = false
  }
}

watch(
  () => route.params.articleId,
  loadArticle,
  { immediate: true },
)
</script>

<template>
  <div ref="pageRoot" class="storefront-page care-detail-page">
    <SiteHeader />

    <main v-if="loading" class="inner-main storefront-shell">
      <div class="empty-state" aria-live="polite">
        <p class="storefront-eyebrow">LOADING</p>
        <h1>正在读取养护文章</h1>
        <p>正在加载已发布的正文与图片。</p>
      </div>
    </main>

    <main v-else-if="article" class="inner-main">
      <article>
        <header class="article-header storefront-shell">
          <RouterLink class="article-back" to="/care-guides">
            <ArrowLeft :size="16" :stroke-width="1.5" />
            返回养护知识
          </RouterLink>
          <div class="article-meta reveal">
            <span>{{ article.category }}</span>
            <span>{{ article.material }}</span>
            <span>{{ article.readingTime }}</span>
            <span>{{ article.publishAt }}</span>
          </div>
          <h1 class="article-title reveal">{{ article.title }}</h1>
          <p class="article-summary reveal">{{ article.summary }}</p>
        </header>

        <figure class="article-cover storefront-shell reveal">
          <img
            v-image-state
            :src="article.image"
            :srcset="`${article.imageSmall} 960w, ${article.image} 1600w`"
            sizes="100vw"
            :alt="article.alt"
            width="1600"
            height="900"
            loading="eager"
          />
          <figcaption>{{ article.alt }}</figcaption>
        </figure>

        <div class="article-body storefront-shell">
          <aside class="article-aside">
            <p class="storefront-eyebrow">READING NOTE</p>
            <p>正文为纯文本内容，按自然段落展示，不解析 HTML 或富文本标签。</p>
            <dl>
              <div>
                <dt>关联材质</dt>
                <dd>{{ article.material || '未关联' }}</dd>
              </div>
              <div>
                <dt>内容分类</dt>
                <dd>{{ article.category || '未关联' }}</dd>
              </div>
            </dl>
          </aside>

          <div class="article-content">
            <p v-for="paragraph in article.content" :key="paragraph">
              {{ paragraph }}
            </p>
            <figure
              v-for="image in article.images"
              :key="image.id"
              class="article-inline-image"
            >
              <img
                v-image-state
                :src="image.src"
                :alt="`${article.title}正文图片`"
                loading="lazy"
                width="1600"
                height="900"
              />
            </figure>
            <div class="article-note">
              <BookOpen :size="20" :stroke-width="1.4" />
              <p>
                养护建议会因材质、使用环境和实际状态不同而变化。
                遇到结构性损伤或无法判断的问题时，应优先停止自行处理。
              </p>
            </div>
          </div>
        </div>
      </article>

      <section v-if="relatedArticles.length" class="related-care storefront-shell">
        <div class="inner-section-heading">
          <div>
            <p class="storefront-eyebrow">KEEP READING</p>
            <h2>继续阅读</h2>
          </div>
        </div>
        <div class="related-care-grid">
          <RouterLink
            v-for="item in relatedArticles"
            :key="item.id"
            :to="`/care-guides/${item.id}`"


          >
            <img
              v-image-state
              :src="item.image"
              :alt="item.alt"
              width="1600"
              height="900"
              loading="lazy"
            />
            <span>{{ item.category }} · {{ item.readingTime }}</span>
            <h3>{{ item.title }}</h3>
            <small>
              阅读全文
              <ArrowUpRight :size="15" :stroke-width="1.5" />
            </small>
          </RouterLink>
        </div>
      </section>
    </main>

    <main v-else class="inner-main storefront-shell">
      <div class="empty-state">
        <BookOpen :size="36" :stroke-width="1.3" />
        <h1>文章不存在或尚未发布</h1>
        <p>{{ loadError || '可以返回养护知识列表，继续浏览其他已发布内容。' }}</p>
        <RouterLink class="storefront-button" to="/care-guides">返回养护知识</RouterLink>
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.care-detail-page {
  background:
    linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 24%, var(--store-porcelain) 88%, var(--store-sand) 100%);
}

.article-header {
  padding-block: 42px 60px;
}

.article-back {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: var(--store-ink-soft);
  font-size: 12px;
  text-decoration: none;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 64px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.article-title {
  max-width: 1260px;
  margin: 22px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(54px, 5.5vw, 92px);
  font-weight: 500;
  line-height: 1.12;
  text-wrap: balance;
}

.article-summary {
  max-width: 820px;
  margin: 28px 0 0;
  color: var(--store-ink-soft);
  font-size: 16px;
  line-height: 1.85;
}

.article-cover {
  position: relative;
}

.article-cover img {
  width: 100%;
  aspect-ratio: 16 / 7.6;
  object-fit: cover;
  background: #e7dfd6;
}

.article-cover figcaption {
  margin-top: 10px;
  color: var(--store-ink-soft);
  font-size: 9px;
}

.article-body {
  display: grid;
  grid-template-columns: minmax(220px, 0.36fr) minmax(0, 0.64fr);
  gap: 100px;
  padding-block: 84px 112px;
}

.article-aside {
  align-self: start;
  padding-top: 16px;
  border-top: 1px solid var(--store-line);
}

.article-aside > p:nth-of-type(2) {
  margin: 20px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.8;
}

.article-aside dl {
  margin: 28px 0 0;
}

.article-aside dl div {
  padding: 12px 0;
  border-top: 1px solid var(--store-line);
}

.article-aside dt {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.article-aside dd {
  margin: 6px 0 0;
  font-size: 12px;
}

.article-content {
  max-width: 840px;
}

.article-content > p {
  margin: 0 0 28px;
  color: #42382f;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 22px;
  line-height: 1.95;
}

.article-content > p:first-child::first-letter {
  float: left;
  margin: 8px 12px 0 0;
  color: var(--store-walnut);
  font-size: 76px;
  line-height: 0.72;
}

.article-inline-image {
  margin: 44px 0;
}

.article-inline-image img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  background: #e7dfd6;
}

.article-note {
  display: flex;
  gap: 14px;
  margin-top: 42px;
  padding: 22px;
  color: var(--store-ink-soft);
  background: var(--store-sand);
}

.article-note p {
  margin: 0;
  font-size: 12px;
  line-height: 1.8;
}

.related-care {
  padding-block: 82px 120px;
  border-top: 1px solid var(--store-line);
}

.related-care-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.related-care-grid a {
  color: var(--store-ink);
  text-decoration: none;
}

.related-care-grid img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  background: #e7dfd6;
}

.related-care-grid span {
  display: block;
  margin-top: 16px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.related-care-grid h3 {
  margin: 10px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 30px;
  font-weight: 500;
  line-height: 1.35;
}

.related-care-grid small {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  margin-top: 16px;
  font-size: 11px;
}

@media (max-width: 1080px) {
  .article-body {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  .article-aside {
    max-width: 480px;
  }
}

@media (max-width: 760px) {
  .article-header {
    padding-block: 28px 42px;
  }

  .article-meta {
    margin-top: 42px;
  }

  .article-title {
    font-size: 46px;
  }

  .article-summary {
    font-size: 14px;
  }

  .article-cover img {
    aspect-ratio: 4 / 3;
  }

  .article-body {
    padding-block: 54px 76px;
  }

  .article-content > p {
    font-size: 18px;
    line-height: 1.9;
  }

  .related-care {
    padding-block: 58px 84px;
  }

  .related-care-grid {
    grid-template-columns: 1fr;
  }
}
</style>
