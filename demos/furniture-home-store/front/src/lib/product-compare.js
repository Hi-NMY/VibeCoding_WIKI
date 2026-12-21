export const COMPARE_STORAGE_KEY =
  'vibe-coding-wiki:furniture-home-store:front:compare:v1'

export function loadCompareProducts() {
  if (typeof window === 'undefined') return []
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(COMPARE_STORAGE_KEY) || '[]')
    return Array.isArray(stored)
      ? stored.filter((item) => item && item.id).slice(0, 4)
      : []
  } catch {
    return []
  }
}

export function saveCompareProducts(items) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify(Array.isArray(items) ? items.slice(0, 4) : []),
    )
  } catch {
    // 忽略浏览器禁用本地存储时的对比栏持久化失败。
  }
}

export function toggleCompareProduct(product, currentItems = loadCompareProducts()) {
  const items = Array.isArray(currentItems) ? [...currentItems] : []
  const existingIndex = items.findIndex((item) => String(item.id) === String(product.id))
  if (existingIndex >= 0) {
    items.splice(existingIndex, 1)
    saveCompareProducts(items)
    return { items, added: false }
  }
  if (items.length >= 4) {
    throw new Error('对比栏最多保留 4 件商品')
  }
  if (
    items.length &&
    String(items[0].categoryId) !== String(product.categoryId)
  ) {
    throw new Error('不同品类的家具不能同时对比，请先清空对比栏')
  }
  items.push(product)
  saveCompareProducts(items)
  return { items, added: true }
}
