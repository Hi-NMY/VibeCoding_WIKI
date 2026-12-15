import { describe, expect, it } from 'vitest'

import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'
import { validateProjects } from '../apps/portfolio/src/data/validateProjects.js'

const CONFIRMED_PROJECT_SLUGS = [
  'camping-gear-marketplace',
  'cultural-creative-mall',
  'home-textile-factory-store',
  'pet-toy-store',
  'smart-home-mall',
  'sports-marketplace-community',
  'travel-gear-store',
]

function availableProject(overrides = {}) {
  return {
    slug: 'sample-project',
    title: '示例项目',
    summary: '用于验证 manifest 规则。',
    businessTypes: ['测试业务'],
    frameworks: ['Vue 3'],
    updatedAt: '2026-12-14',
    theme: {
      accent: '#5f7f8d',
      surface: '#faf6f0',
      ink: '#343a40',
    },
    mockNotice: '仅使用前端 mock 数据。',
    front: {
      available: true,
      entryPath: '/demos/sample-project/front/',
      resetSupported: true,
    },
    admin: {
      available: false,
      entryPath: null,
      resetSupported: false,
    },
    ...overrides,
  }
}

describe('project manifest validation', () => {
  it('contains exactly the confirmed seven-project slug set', () => {
    expect(() => validateProjects(portfolioProjects)).not.toThrow()
    expect(portfolioProjects.map((project) => project.slug).sort()).toEqual(
      [...CONFIRMED_PROJECT_SLUGS].sort(),
    )
  })

  it('declares only the two isolated pet toy demos as available and reset-capable', () => {
    const available = portfolioProjects.flatMap((project) =>
      ['front', 'admin']
        .filter((side) => project[side].available)
        .map((side) => ({
          slug: project.slug,
          side,
          entryPath: project[side].entryPath,
          resetSupported: project[side].resetSupported,
        })),
    )

    expect(available).toEqual([
      {
        slug: 'pet-toy-store',
        side: 'front',
        entryPath: '/demos/pet-toy-store/front/',
        resetSupported: true,
      },
      {
        slug: 'pet-toy-store',
        side: 'admin',
        entryPath: '/demos/pet-toy-store/admin/',
        resetSupported: true,
      },
    ])
  })

  it('accepts a complete project with an available side', () => {
    expect(() => validateProjects([availableProject()])).not.toThrow()
  })

  it.each([
    ['missing required fields', [{ slug: 'incomplete' }], 'required field'],
    [
      'duplicate slugs',
      [availableProject(), availableProject()],
      'Duplicate project slug',
    ],
    [
      'missing entry for an available side',
      [availableProject({ front: { available: true, entryPath: null, resetSupported: false } })],
      'must stay inside',
    ],
    [
      'path escaping the demo namespace',
      [
        availableProject({
          front: {
            available: true,
            entryPath: '/demos/another-project/front/',
            resetSupported: false,
          },
        }),
      ],
      'must stay inside',
    ],
    [
      'an invalid project theme color',
      [availableProject({ theme: { ...availableProject().theme, accent: 'red' } })],
      'six-digit hex color',
    ],
  ])('rejects %s', (_, projects, message) => {
    expect(() => validateProjects(projects)).toThrow(message)
  })
})
