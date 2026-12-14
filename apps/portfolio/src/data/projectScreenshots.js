import campingScreenshot from '../assets/images/projects/camping-gear-marketplace.png'
import culturalScreenshot from '../assets/images/projects/cultural-creative-mall.png'
import textileScreenshot from '../assets/images/projects/home-textile-factory-store.png'
import petScreenshot from '../assets/images/projects/pet-toy-store.png'
import smartHomeScreenshot from '../assets/images/projects/smart-home-mall.png'
import sportsScreenshot from '../assets/images/projects/sports-marketplace-community.png'
import travelScreenshot from '../assets/images/projects/travel-gear-store.png'

export const projectScreenshots = Object.freeze({
  'camping-gear-marketplace': campingScreenshot,
  'cultural-creative-mall': culturalScreenshot,
  'home-textile-factory-store': textileScreenshot,
  'pet-toy-store': petScreenshot,
  'smart-home-mall': smartHomeScreenshot,
  'sports-marketplace-community': sportsScreenshot,
  'travel-gear-store': travelScreenshot,
})

export function getProjectScreenshot(project) {
  return projectScreenshots[project.slug] ?? ''
}
