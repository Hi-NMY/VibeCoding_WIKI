import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'
import { collectWorkspaceBuild } from '../tools/build-workspace.mjs'

const temporaryRoots = []

function fixtureWorkspace() {
  const root = mkdtempSync(join(tmpdir(), 'vibe-workspace-'))
  temporaryRoots.push(root)
  mkdirSync(join(root, 'apps/portfolio/dist/assets'), { recursive: true })
  writeFileSync(join(root, 'apps/portfolio/dist/index.html'), '<div id="app"></div>')
  writeFileSync(join(root, 'apps/portfolio/dist/assets/app.js'), 'console.log("app")')
  mkdirSync(join(root, 'dist'), { recursive: true })
  writeFileSync(join(root, 'dist/stale.txt'), 'stale')
  return root
}

function availableProject() {
  const source = portfolioProjects[0]
  return {
    ...source,
    previews: {
      ...source.previews,
      front: {
        available: true,
        entryPath: `/demos/${source.slug}/front/`,
        resetSupported: true,
      },
    },
  }
}

afterEach(() => {
  while (temporaryRoots.length) {
    const root = temporaryRoots.pop()
    const resolvedRoot = join(root)
    if (!resolvedRoot.startsWith(join(tmpdir(), 'vibe-workspace-'))) {
      throw new Error(`Refusing to remove unexpected fixture path: ${resolvedRoot}`)
    }
    rmSync(resolvedRoot, { recursive: true, force: true })
  }
})

describe('workspace build collector', () => {
  it('creates a fresh deployment root and copies declared demo outputs', () => {
    const root = fixtureWorkspace()
    const project = availableProject()
    const demoOutput = join(root, 'demos', project.slug, 'front', 'dist')
    mkdirSync(demoOutput, {
      recursive: true,
    })
    writeFileSync(join(demoOutput, 'index.html'), '<div>demo</div>')

    const result = collectWorkspaceBuild({
      workspaceRoot: root,
      outputDir: join(root, 'dist'),
      portfolioOutput: join(root, 'apps/portfolio/dist'),
      projects: [project],
    })

    expect(result.demoCount).toBe(1)
    expect(existsSync(join(root, 'dist/stale.txt'))).toBe(false)
    expect(existsSync(join(root, 'dist/index.html'))).toBe(true)
    expect(existsSync(join(root, 'dist', 'demos', project.slug, 'front', 'index.html'))).toBe(true)
  })

  it('rejects a missing demo output', () => {
    const root = fixtureWorkspace()

    expect(() =>
      collectWorkspaceBuild({
        workspaceRoot: root,
        outputDir: join(root, 'dist'),
        portfolioOutput: join(root, 'apps/portfolio/dist'),
        projects: [availableProject()],
      }),
    ).toThrow('build is missing')
  })

  it('collects the pet toy front and admin demos once at their declared entries', () => {
    const root = fixtureWorkspace()
    const project = portfolioProjects.find((item) => item.slug === 'pet-toy-store')
    for (const side of ['front', 'admin']) {
      const output = join(root, 'demos', project.slug, side, 'dist')
      mkdirSync(output, { recursive: true })
      writeFileSync(join(output, 'index.html'), `<div>${side}</div>`)
    }

    const result = collectWorkspaceBuild({
      workspaceRoot: root,
      outputDir: join(root, 'dist'),
      portfolioOutput: join(root, 'apps/portfolio/dist'),
      projects: [project],
    })

    expect(result.demoCount).toBe(2)
    expect(existsSync(join(root, 'dist/demos/pet-toy-store/front/index.html'))).toBe(true)
    expect(existsSync(join(root, 'dist/demos/pet-toy-store/admin/index.html'))).toBe(true)
    expect(existsSync(join(root, 'dist/demos/pet-toy-store/front/front/index.html'))).toBe(false)
  })

  it('collects furniture front and admin alongside pet toy without cross-namespace copies', () => {
    const root = fixtureWorkspace()
    const projects = portfolioProjects.filter((item) => item.previews.front.available)
    for (const project of projects) {
      for (const side of ['front', 'admin']) {
        const output = join(root, 'demos', project.slug, side, 'dist')
        mkdirSync(output, { recursive: true })
        writeFileSync(join(output, 'index.html'), `<div>${project.slug}-${side}</div>`)
      }
    }

    const result = collectWorkspaceBuild({
      workspaceRoot: root,
      outputDir: join(root, 'dist'),
      portfolioOutput: join(root, 'apps/portfolio/dist'),
      projects,
    })

    expect(result.demoCount).toBe(4)
    for (const project of projects) {
      for (const side of ['front', 'admin']) {
        expect(
          existsSync(join(root, 'dist/demos', project.slug, side, 'index.html')),
        ).toBe(true)
      }
    }
    expect(existsSync(join(root, 'dist/demos/furniture-home-store/front/admin/index.html'))).toBe(
      false,
    )
  })

  it('rejects duplicate or unsafe deployment paths', () => {
    const root = fixtureWorkspace()
    const project = availableProject()
    const duplicate = {
      ...project,
      slug: 'another-project',
      previews: {
        ...project.previews,
        front: {
          ...project.previews.front,
          entryPath: '/demos/another-project/front/../escape/',
        },
      },
    }

    expect(() =>
      collectWorkspaceBuild({
        workspaceRoot: root,
        outputDir: join(root, 'dist'),
        portfolioOutput: join(root, 'apps/portfolio/dist'),
        projects: [project, duplicate],
      }),
    ).toThrow('previews.front.entryPath must stay inside')
  })
})
