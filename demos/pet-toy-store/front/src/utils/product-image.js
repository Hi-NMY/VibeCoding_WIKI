import heroImage from '@/assets/images/hero-pets-toys.webp'
import carrotImage from '@/assets/images/products/carrot.webp'
import dinoImage from '@/assets/images/products/dino.webp'
import duckImage from '@/assets/images/products/duck.webp'
import fishImage from '@/assets/images/products/fish.webp'
import flowerImage from '@/assets/images/products/flower.webp'
import ropeImage from '@/assets/images/products/rope.webp'

const productNameImages = [
  { keyword: '小鱼', image: fishImage },
  { keyword: '恐龙', image: dinoImage },
  { keyword: '鸭', image: duckImage },
  { keyword: '胡萝卜', image: carrotImage },
  { keyword: '绳', image: ropeImage },
  { keyword: '鸟', image: ropeImage },
  { keyword: '花', image: flowerImage },
]

export function resolveProductImage(productName, remoteImage) {
  const fallback = productNameImages.find((item) =>
    String(productName || '').includes(item.keyword),
  )?.image
  if (fallback) return fallback
  return remoteImage || heroImage
}
