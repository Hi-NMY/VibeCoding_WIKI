import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  PORTFOLIO_CONFIG,
  PORTFOLIO_CONFIG_VERSION,
  portfolioProjects,
} from '../apps/portfolio/src/data/projects.js'
import {
  validatePortfolioConfig,
  validateProjects,
} from '../apps/portfolio/src/data/validateProjects.js'

function project(overrides = {}) {
  const source = portfolioProjects.find((item) => item.slug === 'pet-toy-store')
  return {
    ...source,
    frameworks: [...source.frameworks],
    features: [...source.features],
    businessCategoryIds: [...source.businessCategoryIds],
    presence: { ...source.presence },
    previews: {
      front: { ...source.previews.front },
      admin: { ...source.previews.admin },
    },
    theme: { ...source.theme },
    ...overrides,
  }
}

function configWith(projects, overrides = {}) {
  return {
    ...PORTFOLIO_CONFIG,
    projects,
    ...overrides,
  }
}

function expectInvalid(config, pattern) {
  expect(() => validatePortfolioConfig(config)).toThrow(pattern)
}

describe('portfolio configuration validation', () => {
  it('accepts the maintained configuration through the startup contract', () => {
    expect(PORTFOLIO_CONFIG.version).toBe(PORTFOLIO_CONFIG_VERSION)
    expect(validatePortfolioConfig(PORTFOLIO_CONFIG)).toBe(PORTFOLIO_CONFIG)
    expect(validateProjects(portfolioProjects)).toBe(portfolioProjects)
    expect(portfolioProjects.map((item) => item.slug).sort()).toEqual([
      'camping-gear-marketplace',
      'cultural-creative-mall',
      'furniture-home-store',
      'home-textile-factory-store',
      'mens-formalwear-store',
      'pet-toy-store',
      'smart-home-mall',
      'sports-marketplace-community',
      'travel-gear-store',
    ])
  })

  it('validates the configuration before the startup module can mount Vue', () => {
    const source = readFileSync(resolve(process.cwd(), 'apps/portfolio/src/main.js'), 'utf8')
    expect(source.indexOf('validatePortfolioConfig(PORTFOLIO_CONFIG)')).toBeGreaterThan(-1)
    expect(source.indexOf('validatePortfolioConfig(PORTFOLIO_CONFIG)')).toBeLessThan(
      source.indexOf('createApp(App)'),
    )
  })

  it('keeps C端 and 管理后台 existence true for every project while menswear, furniture, and pet toy publish previews', () => {
    expect(portfolioProjects.every((item) => item.presence.front)).toBe(true)
    expect(portfolioProjects.every((item) => item.presence.admin)).toBe(true)
    expect(portfolioProjects.every((item) => !item.presence.miniProgram)).toBe(true)
    expect(
      portfolioProjects.flatMap((item) =>
        Object.entries(item.previews)
          .filter(([, preview]) => preview.available)
          .map(([side]) => `${item.slug}:${side}`),
      ),
    ).toEqual([
      'furniture-home-store:front',
      'furniture-home-store:admin',
      'mens-formalwear-store:front',
      'mens-formalwear-store:admin',
      'pet-toy-store:front',
      'pet-toy-store:admin',
    ])
  })

  it('accepts one complete project with independent existence and preview records', () => {
    const candidate = project({
      slug: 'sample-project',
      presence: { front: true, admin: false, miniProgram: false },
      previews: {
        front: { available: false, entryPath: null, resetSupported: false },
        admin: { available: false, entryPath: null, resetSupported: false },
      },
    })
    expect(() => validatePortfolioConfig(configWith([candidate]))).not.toThrow()
  })

  it('rejects unsupported versions, missing labels, and duplicate option IDs', () => {
    expectInvalid(configWith(portfolioProjects, { version: 2 }), /version/)
    expectInvalid(
      configWith(portfolioProjects, {
        businessCategories: [{ id: 'commerce', label: '' }],
      }),
      /businessCategories\[0\]\.label/,
    )
    expectInvalid(
      configWith(portfolioProjects, {
        presenceOptions: [
          { id: 'front', label: 'C端' },
          { id: 'front', label: '重复端' },
        ],
      }),
      /presenceOptions\[1\]\.id duplicates front/,
    )
  })

  it('rejects missing scalar fields and empty required lists with project and field names', () => {
    expectInvalid(configWith([project({ title: ' ' })]), /pet-toy-store\.title/)
    expectInvalid(configWith([project({ cardSummary: '' })]), /pet-toy-store\.cardSummary/)
    expectInvalid(configWith([project({ frameworks: [] })]), /pet-toy-store\.frameworks/)
    expectInvalid(configWith([project({ features: [' '] })]), /pet-toy-store\.features/)
    expectInvalid(
      configWith([project({ businessCategoryIds: [] })]),
      /pet-toy-store\.businessCategoryIds/,
    )
  })

  it('rejects malformed and duplicate English slugs', () => {
    expectInvalid(
      configWith([project({ slug: 'Pet Toy' })]),
      /project #0\.slug must be a stable English slug/,
    )
    expectInvalid(
      configWith([project(), project()]),
      /pet-toy-store\.slug duplicates pet-toy-store/,
    )
  })

  it('rejects invalid calendar dates and theme colors', () => {
    expectInvalid(configWith([project({ updatedAt: '2026-02-30' })]), /updatedAt/)
    expectInvalid(
      configWith([project({ theme: { ...project().theme, accent: 'red' } })]),
      /theme\.accent/,
    )
  })

  it('rejects unknown or multiple category references', () => {
    expectInvalid(
      configWith([project({ businessCategoryIds: ['unknown'] })]),
      /pet-toy-store\.businessCategoryIds/,
    )
    expectInvalid(
      configWith([project({ businessSubcategoryId: ['pet-retail', 'outdoor-camping'] })]),
      /pet-toy-store\.businessSubcategoryId/,
    )
    expectInvalid(
      configWith([project({ businessSubcategoryId: 'unknown' })]),
      /pet-toy-store\.businessSubcategoryId/,
    )
  })

  it('rejects missing, non-boolean, or unknown presence flags', () => {
    expectInvalid(
      configWith([project({ presence: { front: true, admin: true } })]),
      /pet-toy-store\.presence\.miniProgram/,
    )
    expectInvalid(
      configWith([project({ presence: { front: 'yes', admin: true, miniProgram: false } })]),
      /pet-toy-store\.presence\.front/,
    )
    expectInvalid(
      configWith([
        project({ presence: { front: true, admin: true, miniProgram: false, web: true } }),
      ]),
      /pet-toy-store\.presence\.web/,
    )
  })

  it('rejects unsafe screenshot and preview publication paths', () => {
    expectInvalid(
      configWith([project({ screenshot: '/assets/images/projects/../secret.png' })]),
      /pet-toy-store\.screenshot/,
    )
    expectInvalid(
      configWith([
        project({
          previews: {
            front: {
              available: true,
              entryPath: '/demos/pet-toy-store/front/../../admin/',
              resetSupported: true,
            },
            admin: { available: false, entryPath: null, resetSupported: false },
          },
        }),
      ]),
      /pet-toy-store\.previews\.front\.entryPath/,
    )
  })

  it('rejects invalid unpublished and wrong-side preview publication records', () => {
    expectInvalid(
      configWith([
        project({
          previews: {
            front: {
              available: false,
              entryPath: '/demos/pet-toy-store/front/',
              resetSupported: false,
            },
            admin: { available: false, entryPath: null, resetSupported: false },
          },
        }),
      ]),
      /pet-toy-store\.previews\.front\.entryPath must be null/,
    )
    expectInvalid(
      configWith([
        project({
          previews: {
            front: {
              available: true,
              entryPath: '/demos/pet-toy-store/admin/',
              resetSupported: true,
            },
            admin: { available: false, entryPath: null, resetSupported: false },
          },
        }),
      ]),
      /pet-toy-store\.previews\.front\.entryPath must stay inside \/demos\/pet-toy-store\/front\//,
    )
  })
})
