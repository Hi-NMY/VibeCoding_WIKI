import heroImage from '@/assets/images/home/processed/hero-living-room-1600.webp'
import heroImageSmall from '@/assets/images/home/processed/hero-living-room-960.webp'
import bedroomImage from '@/assets/images/home/processed/scene-bedroom-1600.webp'
import bedroomImageSmall from '@/assets/images/home/processed/scene-bedroom-960.webp'
import diningImage from '@/assets/images/home/processed/scene-dining-1600.webp'
import diningImageSmall from '@/assets/images/home/processed/scene-dining-960.webp'
import studyImage from '@/assets/images/home/processed/scene-study-1600.webp'
import studyImageSmall from '@/assets/images/home/processed/scene-study-960.webp'
import materialImage from '@/assets/images/home/processed/craft-material-1600.webp'
import materialImageSmall from '@/assets/images/home/processed/craft-material-960.webp'

const sceneVisuals = {
  客厅: {
    image: heroImage,
    imageSmall: heroImageSmall,
    alt: '自然光下的米白沙发、原木茶几与绿植组成的客厅',
  },
  卧室: {
    image: bedroomImage,
    imageSmall: bedroomImageSmall,
    alt: '柔和晨光下的米色软包床与亚麻床品',
  },
  餐厅: {
    image: diningImage,
    imageSmall: diningImageSmall,
    alt: '午后自然光下的胡桃木餐桌与米白餐椅',
  },
  书房: {
    image: studyImage,
    imageSmall: studyImageSmall,
    alt: '原木书桌、阅读椅与暖光台灯组成的书房',
  },
}

const materialVisual = {
  image: materialImage,
  imageSmall: materialImageSmall,
  alt: '胡桃木、亚麻织物与哑光黄铜组成的材质细节',
}

function getSceneVisual(sceneName) {
  return sceneVisuals[sceneName] || materialVisual
}

function formatContentDate(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function readingTime(text) {
  const length = String(text || '').replace(/\s+/g, '').length
  return `${Math.max(1, Math.ceil(length / 300))} 分钟`
}

const englishNames = {
  客厅: 'Living Room',
  卧室: 'Bedroom',
  餐厅: 'Dining Room',
  书房: 'Study',
}

export function resolveMediaUrl(value) {
  if (!value) return ''
  if (/^(https?:)?\/\//.test(value) || value.startsWith('data:')) return value
  return value.startsWith('/') ? value : `/${value}`
}

export function normalizeScene(scene) {
  const visual = sceneVisuals[scene.sceneName] || materialVisual
  return {
    id: String(scene.sceneId),
    name: scene.sceneName,
    english: englishNames[scene.sceneName] || 'Furniture Scene',
    description: scene.descriptionText || '从真实生活动作出发，组织家具的尺度与材质。',
    story: scene.descriptionText || '以空间动线、光线与日常使用方式为线索，找到适合这个房间的家具。',
    image: resolveMediaUrl(scene.coverUrl) || visual.image,
    imageSmall: resolveMediaUrl(scene.coverUrl) || visual.imageSmall,
    alt: visual.alt,
  }
}

export function normalizeProduct(product) {
  const visual = sceneVisuals[product.sceneNames?.[0]] || materialVisual
  const uploadedImage = resolveMediaUrl(product.mainImageUrl)
  return {
    id: String(product.productId),
    name: product.productName,
    subtitle: product.subtitle || '',
    summary: product.subtitle || '以克制的比例、自然的材质与稳定的使用体验，进入日常生活。',
    categoryId: String(product.categoryId),
    categoryName: product.categoryName,
    style: product.styleName,
    materials: product.materialNames?.length ? product.materialNames : [],
    sceneId: String(product.sceneIds?.[0] || ''),
    sceneIds: (product.sceneIds || []).map(String),
    sceneName: product.sceneNames?.[0] || '家具',
    sceneNames: product.sceneNames || [],
    price: Number(product.minPrice || 0),
    priceMax: Number(product.maxPrice || product.minPrice || 0),
    stock: Number(product.availableStock || 0),
    skuCount: Number(product.skuCount || 0),
    sales: Number(product.salesCount || 0),
    visible: Boolean(product.visible),
    dimensions: {
      height: Number(product.minHeightCm || 0),
      width: Number(product.minWidthCm || 0),
      depth: Number(product.minLengthCm || 0),
    },
    image: uploadedImage || visual.image,
    imageSmall: uploadedImage || visual.imageSmall,
    alt: visual.alt,
    gallery: [{ src: uploadedImage || visual.image, small: uploadedImage || visual.imageSmall, alt: visual.alt }],
  }
}

export function normalizeProductDetail(product) {
  const base = normalizeProduct({
    ...product,
    productId: product.productId,
    productName: product.productName,
    sceneIds: product.scenes?.map((scene) => scene.sceneId),
    sceneNames: product.scenes?.map((scene) => scene.sceneName),
    materialIds: product.materials?.map((material) => material.itemId),
    materialNames: product.materials?.map((material) => material.name),
    mainImageUrl: product.mainImageUrl,
    minLengthCm: product.skus?.[0]?.lengthCm,
    minWidthCm: product.skus?.[0]?.widthCm,
    minHeightCm: product.skus?.[0]?.heightCm,
  })

  const images = (product.images || [])
    .map((image) => resolveMediaUrl(image.imageUrl))
    .filter(Boolean)
  const galleryUrls = [resolveMediaUrl(product.mainImageUrl), ...images].filter(
    (url, index, values) => url && values.indexOf(url) === index,
  )
  const gallery = (galleryUrls.length ? galleryUrls : [base.image]).map((src, index) => ({
    src,
    small: src,
    alt: index === 0 ? base.alt : `${product.productName}图片 ${index + 1}`,
  }))

  const specs = (product.specs || []).map((spec) => ({
    id: String(spec.specId),
    name: spec.specName,
    values: (spec.values || []).map((value) => ({
      id: String(value.specValueId),
      name: value.specValue,
    })),
  }))
  const skus = (product.skus || []).map((sku) => ({
    id: String(sku.skuId),
    code: sku.skuCode,
    price: Number(sku.salePrice),
    image: resolveMediaUrl(sku.imageUrl),
    length: Number(sku.lengthCm || 0),
    width: Number(sku.widthCm || 0),
    height: Number(sku.heightCm || 0),
    status: Number(sku.status),
    stock: Number(sku.availableStock || 0),
    specValues: sku.specValues || [],
  }))

  return {
    ...base,
    story: product.descriptionText || base.summary,
    sales: Number(product.salesCount || 0),
    gallery,
    specs,
    skus,
    careArticles: (product.relatedCareArticles || []).map(normalizeCareArticle),
  }
}

export function normalizeSpaceCollection(collection) {
  const visual = getSceneVisual(collection.sceneName)
  const cover = resolveMediaUrl(collection.coverUrl) || visual.image
  const products = (collection.items || []).map((item) => ({
    ...normalizeProduct(item.product),
    recommendQuantity: Number(item.recommendQuantity || 1),
    recommendSortNo: Number(item.sortNo || 0),
  }))
  const prices = products
    .flatMap((product) => [product.price, product.priceMax])
    .filter((price) => Number.isFinite(price) && price > 0)
  const minPrice = Number(collection.minPrice || (prices.length ? Math.min(...prices) : 0))
  const maxPrice = Number(collection.maxPrice || (prices.length ? Math.max(...prices) : 0))

  return {
    id: String(collection.collectionId),
    name: collection.collectionName,
    sceneId: String(collection.sceneId || ''),
    sceneName: collection.sceneName || '空间',
    description: collection.descriptionText || '从真实生活动作出发，组织家具的尺度与材质。',
    image: cover,
    imageSmall: cover,
    alt: visual.alt,
    products,
    productCount: Number(collection.productCount || products.length),
    minPrice,
    maxPrice,
    sortNo: Number(collection.sortNo || 0),
    status: Number(collection.status || 0),
    createdAt: collection.createdAt,
    updatedAt: collection.updatedAt,
  }
}

export function normalizeCareArticle(article) {
  const title = article.title || '养护文章'
  const summary = article.summaryText || ''
  const cover = resolveMediaUrl(article.coverUrl) || materialVisual.image
  const materialNames = article.materialNames || []
  const categoryNames = article.categoryNames || []
  return {
    id: String(article.articleId),
    title,
    summary,
    image: cover,
    imageSmall: cover,
    alt: `${title}封面`,
    materialIds: (article.materialIds || []).map(String),
    materialNames,
    material: materialNames.join(' · '),
    categoryIds: (article.categoryIds || []).map(String),
    categoryNames,
    category: categoryNames.join(' · ') || '家居养护',
    readingTime: readingTime(`${title}${summary}${article.contentText || ''}`),
    publishAt: formatContentDate(article.publishAt),
    status: Number(article.status || 0),
    sortNo: Number(article.sortNo || 0),
  }
}

export function normalizeCareArticleDetail(article) {
  const normalized = normalizeCareArticle(article)
  const paragraphs = String(article.contentText || '')
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
  return {
    ...normalized,
    contentText: article.contentText || '',
    content: paragraphs,
    images: (article.images || [])
      .map((image) => ({
        id: String(image.imageId),
        src: resolveMediaUrl(image.imageUrl),
        sortNo: Number(image.sortNo || 0),
      }))
      .filter((image) => image.src)
      .sort((left, right) => left.sortNo - right.sortNo),
  }
}
