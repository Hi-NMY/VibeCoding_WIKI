import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'

import { findProjectBySlug } from '../apps/portfolio/src/data/projects.js'
import {
  createPortfolioRouter,
  previewPath,
  projectDetailPath,
} from '../apps/portfolio/src/router/index.js'

beforeEach(() => {
  window.scrollTo = vi.fn()
})

describe('portfolio router', () => {
  it('generates project and preview paths', () => {
    expect(projectDetailPath('pet-toy-store')).toBe('/projects/pet-toy-store')
    expect(previewPath('pet-toy-store', 'front')).toBe('/preview/pet-toy-store/front?start=1')
    expect(previewPath('pet-toy-store', 'admin', { autoStart: false })).toBe(
      '/preview/pet-toy-store/admin',
    )
  })

  it('resolves catalog, detail, and preview routes', async () => {
    const router = createPortfolioRouter(createMemoryHistory())

    await router.push('/projects')
    expect(router.currentRoute.value.name).toBe('projects')
    expect(router.currentRoute.value.meta.appHeader).toBeUndefined()

    await router.push('/projects/pet-toy-store')
    expect(router.currentRoute.value.name).toBe('project')
    expect(router.currentRoute.value.params.slug).toBe('pet-toy-store')
    expect(router.currentRoute.value.meta.appHeader).toBeUndefined()

    await router.push('/preview/pet-toy-store/admin')
    expect(router.currentRoute.value.name).toBe('preview')
    expect(router.currentRoute.value.params).toMatchObject({
      slug: 'pet-toy-store',
      side: 'admin',
    })
    expect(router.currentRoute.value.meta.appHeader).toBeUndefined()
  })

  it('keeps unknown project slugs on an explicit unavailable route', async () => {
    const router = createPortfolioRouter(createMemoryHistory())
    await router.push('/projects/not-a-project')

    expect(router.currentRoute.value.name).toBe('project')
    expect(findProjectBySlug('not-a-project')).toBeNull()
  })
})
