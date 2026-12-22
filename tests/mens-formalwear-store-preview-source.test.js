import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const projectRoot = process.cwd()
const frontRoot = resolve(projectRoot, 'demos/mens-formalwear-store/front')
const adminRoot = resolve(projectRoot, 'demos/mens-formalwear-store/admin')
const sourceExtensions = new Set(['.js', '.ts', '.vue'])

function collectSourceFiles(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && sourceExtensions.has(extname(entry.name).toLowerCase()))
    .map((entry) => join(entry.parentPath, entry.name))
}

function sourceText(directory) {
  return collectSourceFiles(directory)
    .map((filePath) => readFileSync(filePath, 'utf8'))
    .join('\n')
}

describe('mens-formalwear-store portfolio preview boundaries', () => {
  it('uses independent safe bases, hash routers, startup mock installation, and readiness', () => {
    for (const [root, side] of [
      [frontRoot, 'front'],
      [adminRoot, 'admin'],
    ]) {
      const vite = readFileSync(resolve(root, 'vite.config.js'), 'utf8')
      const router = readFileSync(resolve(root, 'src/router/index.js'), 'utf8')
      const main = readFileSync(resolve(root, 'src/main.js'), 'utf8')
      expect(vite).toContain(`base: '/demos/mens-formalwear-store/${side}/'`)
      expect(vite).not.toContain('proxy:')
      expect(vite).not.toContain("host: '0.0.0.0'")
      expect(router).toContain('createWebHashHistory(import.meta.env.BASE_URL)')
      expect(router).not.toContain('createWebHistory(')
      expect(main).toContain('installDemoMockRuntime(')
      expect(main).toContain('router.isReady()')
      expect(main).toContain("projectSlug: 'mens-formalwear-store'")
      expect(main).toContain(`side: '${side}'`)
    }
  })

  it('keeps every internal navigation inside the current iframe without popup capability', () => {
    const popupNavigation = /(?:target\s*=\s*["']_blank["']|window\.open\s*\()/
    const anchorNavigation = /<a\b/
    const offendingFiles = [frontRoot, adminRoot]
      .flatMap((root) => collectSourceFiles(resolve(root, 'src')))
      .filter((filePath) => {
        const text = readFileSync(filePath, 'utf8')
        return popupNavigation.test(text) || anchorNavigation.test(text)
      })
    expect(offendingFiles).toEqual([])

    const host = readFileSync(
      resolve(projectRoot, 'apps/portfolio/src/components/DemoPreview.vue'),
      'utf8',
    )
    const sandbox = host.match(/\bsandbox="([^"]+)"/)?.[1].split(/\s+/) ?? []
    expect(sandbox).toEqual(
      expect.arrayContaining([
        'allow-scripts',
        'allow-forms',
        'allow-downloads',
        'allow-same-origin',
      ]),
    )
    expect(sandbox).not.toContain('allow-popups')
    expect(sandbox).not.toContain('allow-popups-to-escape-sandbox')
  })

  it('keeps source runtime free of live backend, file server, lockfile, and QA artifacts', () => {
    for (const [root, side] of [
      [frontRoot, 'front'],
      [adminRoot, 'admin'],
    ]) {
      expect(existsSync(resolve(root, 'package-lock.json'))).toBe(false)
      expect(existsSync(resolve(root, 'qa'))).toBe(false)
      expect(existsSync(resolve(root, '.run'))).toBe(false)
      expect(existsSync(resolve(root, 'node_modules'))).toBe(false)
      const text = sourceText(resolve(root, 'src'))
      expect(text).not.toContain('localhost')
      expect(text).not.toContain('/profile/')
      expect(text).not.toContain('/api/base')
      expect(text).toContain(`/demos/mens-formalwear-store/${side}/media/`)
      const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
      expect(pkg.name).toBe(`@vibe-coding-wiki/mens-formalwear-store-${side}`)
      expect(pkg.dependencies['@vibe-coding-wiki/mock-runtime']).toBe('0.1.0')
    }
  })

  it('localizes all referenced source product, content, avatar, and review images', () => {
    for (const side of ['front', 'admin']) {
      const mediaRoot = resolve(projectRoot, `demos/mens-formalwear-store/${side}/public/media`)
      const mediaFiles = readdirSync(mediaRoot, { recursive: true, withFileTypes: true }).filter(
        (entry) => entry.isFile(),
      )
      expect(mediaFiles).toHaveLength(9)
      for (const file of mediaFiles) {
        expect(readFileSync(join(file.parentPath, file.name)).byteLength).toBeGreaterThan(1024)
      }
      for (const file of [
        'product/home-hero-1600.webp',
        'product/home-scenes-1600.webp',
        'product/home-tailoring-1600.webp',
        'product/product-shirt-1600.webp',
        'product/product-tie-1600.webp',
        'avatar/21033f9c1f0d4203a96dab567ede06b8.jpg',
        'review/03243b1725194a7e87696b55d1ecee89.webp',
      ]) {
        expect(existsSync(resolve(mediaRoot, file))).toBe(true)
      }
    }
    const sourceAssets = resolve(frontRoot, 'src/assets/images')
    for (const file of [
      'home/home-hero-1600.webp',
      'home/home-scenes-1600.webp',
      'home/home-tailoring-1600.webp',
      'products/product-shirt-1600.webp',
      'products/product-tie-1600.webp',
    ]) {
      expect(existsSync(resolve(sourceAssets, file))).toBe(true)
    }
  })

  it('wires both reset bridges to scoped in-memory and storage cleanup without origin clear', () => {
    const frontMain = readFileSync(resolve(frontRoot, 'src/main.js'), 'utf8')
    const adminMain = readFileSync(resolve(adminRoot, 'src/main.js'), 'utf8')
    const frontMock = readFileSync(resolve(frontRoot, 'src/mock/index.js'), 'utf8')
    const adminMock = readFileSync(resolve(adminRoot, 'src/mock/index.js'), 'utf8')
    expect(frontMain).toContain('useAuthStore(pinia).clearSession()')
    expect(frontMain).toContain('useCartStore(pinia).reset()')
    expect(adminMain).toContain('useAdminAuthStore(pinia).clearSession()')
    expect(frontMock).toContain("side: 'front'")
    expect(frontMock).toContain('clearFrontPreviewSession(targetWindow)')
    expect(frontMock).toContain('reloadOnReset: true')
    expect(adminMock).toContain("side: 'admin'")
    expect(adminMock).toContain('clearAdminPreviewSession(targetWindow)')
    expect(adminMock).toContain('reloadOnReset: true')
    const allSource = `${sourceText(resolve(frontRoot, 'src'))}\n${sourceText(
      resolve(adminRoot, 'src'),
    )}`
    expect(allSource).not.toMatch(/(?:localStorage|sessionStorage)\.clear\(\)/)
  })
})
