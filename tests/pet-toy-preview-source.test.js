import { readFileSync, readdirSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const projectRoot = process.cwd()
const demoSourceRoots = [
  resolve(projectRoot, 'demos/pet-toy-store/front/src'),
  resolve(projectRoot, 'demos/pet-toy-store/admin/src'),
]
const sourceExtensions = new Set(['.js', '.ts', '.vue'])

function collectSourceFiles(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() && sourceExtensions.has(extname(entry.name).toLowerCase()),
    )
    .map((entry) => join(entry.parentPath, entry.name))
}

describe('pet toy portfolio preview boundaries', () => {
  it('keeps internal demo navigation in the current browsing context', () => {
    const popupNavigation = /(?:target\s*=\s*["']_blank["']|window\.open\s*\()/
    const offendingFiles = demoSourceRoots
      .flatMap(collectSourceFiles)
      .filter((filePath) => popupNavigation.test(readFileSync(filePath, 'utf8')))

    expect(offendingFiles).toEqual([])
  })

  it('never grants popup capability to the portfolio preview iframe', () => {
    const source = readFileSync(
      resolve(projectRoot, 'apps/portfolio/src/components/DemoPreview.vue'),
      'utf8',
    )
    const sandbox = source.match(/\bsandbox="([^"]+)"/)?.[1]
    expect(sandbox).toBeTruthy()

    const tokens = sandbox.split(/\s+/)
    expect(tokens).toEqual(
      expect.arrayContaining([
        'allow-scripts',
        'allow-forms',
        'allow-downloads',
        'allow-same-origin',
      ]),
    )
    expect(tokens).not.toContain('allow-popups')
    expect(tokens).not.toContain('allow-popups-to-escape-sandbox')
  })

  it('clears each side auth store through the scoped reset bridge', () => {
    const frontSource = readFileSync(
      resolve(projectRoot, 'demos/pet-toy-store/front/src/mock/index.js'),
      'utf8',
    )
    const adminSource = readFileSync(
      resolve(projectRoot, 'demos/pet-toy-store/admin/src/mock/index.js'),
      'utf8',
    )

    expect(frontSource).toMatch(/useAuthStore\(pinia\)\.clear\(\)/)
    expect(frontSource).toMatch(/clearAuthSession\(targetWindow\)/)
    expect(adminSource).toMatch(/useAdminAuthStore\(pinia\)\.clear\(\)/)
    expect(adminSource).toMatch(/clearAdminSession\(targetWindow\)/)
    expect(`${frontSource}\n${adminSource}`).not.toMatch(
      /(?:localStorage|sessionStorage)\.clear\(\)/,
    )
  })
})
