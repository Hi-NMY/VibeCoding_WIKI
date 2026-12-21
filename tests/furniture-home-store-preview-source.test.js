import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const projectRoot = process.cwd()
const frontRoot = resolve(projectRoot, 'demos/furniture-home-store/front')
const adminRoot = resolve(projectRoot, 'demos/furniture-home-store/admin')
const sourceExtensions = new Set(['.js', '.ts', '.vue'])

function collectSourceFiles(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() && sourceExtensions.has(extname(entry.name).toLowerCase()),
    )
    .map((entry) => join(entry.parentPath, entry.name))
}

describe('furniture portfolio preview boundaries', () => {
  it('uses independent safe bases, hash routers, startup mock installation, and readiness', () => {
    for (const [root, side] of [
      [frontRoot, 'front'],
      [adminRoot, 'admin'],
    ]) {
      const vite = readFileSync(resolve(root, 'vite.config.js'), 'utf8')
      const router = readFileSync(resolve(root, 'src/router/index.js'), 'utf8')
      const main = readFileSync(resolve(root, 'src/main.js'), 'utf8')
      expect(vite).toContain(`base: '/demos/furniture-home-store/${side}/'`)
      expect(vite).not.toContain('proxy:')
      expect(router).toContain('createWebHashHistory(import.meta.env.BASE_URL)')
      expect(main).toContain('installDemoMockRuntime()')
      expect(main).toContain('router.isReady()')
      expect(main).toContain("projectSlug: 'furniture-home-store'")
      expect(main).toContain(`side: '${side}'`)
    }
  })

  it('keeps every internal navigation inside the current iframe', () => {
    const popupNavigation = /(?:target\s*=\s*["']_blank["']|window\.open\s*\()/
    const offendingFiles = [frontRoot, adminRoot]
      .flatMap((root) => collectSourceFiles(resolve(root, 'src')))
      .filter((filePath) => popupNavigation.test(readFileSync(filePath, 'utf8')))

    expect(offendingFiles).toEqual([])
  })

  it('removes live backend, file-server, lockfile, build, QA, and unused original-image artifacts', () => {
    for (const root of [frontRoot, adminRoot]) {
      expect(existsSync(resolve(root, 'package-lock.json'))).toBe(false)
      expect(existsSync(resolve(root, 'qa'))).toBe(false)
      expect(existsSync(resolve(root, '.run'))).toBe(false)
      const sourceText = collectSourceFiles(resolve(root, 'src'))
        .map((filePath) => readFileSync(filePath, 'utf8'))
        .join('\n')
      expect(sourceText).not.toContain('/profile/')
      expect(sourceText).not.toContain('localhost:10086')
    }
    expect(existsSync(resolve(frontRoot, 'src/assets/images/home/originals'))).toBe(false)
    expect(existsSync(resolve(adminRoot, 'src/assets/images/collections/SOURCES.md'))).toBe(false)
  })

  it('declares the shared runtime in both workspaces and keeps the host sandbox without popups', () => {
    for (const root of [frontRoot, adminRoot]) {
      const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
      expect(pkg.name).toContain('@vibe-coding-wiki/furniture-home-store-')
      expect(pkg.dependencies['@vibe-coding-wiki/mock-runtime']).toBe('0.1.0')
    }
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

  it('wires both reset bridges to scoped in-memory and storage cleanup', () => {
    const front = readFileSync(resolve(frontRoot, 'src/mock/index.js'), 'utf8')
    const admin = readFileSync(resolve(adminRoot, 'src/mock/index.js'), 'utf8')
    expect(front).toContain("side: 'front'")
    expect(front).toContain('useCommerceStore(pinia).logout()')
    expect(front).toContain('clearAuthSession(targetWindow)')
    expect(front).toContain('removeItem(COMPARE_STORAGE_KEY)')
    expect(admin).toContain("side: 'admin'")
    expect(admin).toContain('useAdminAuthStore(pinia).logoutLocal()')
    expect(admin).toContain('clearAdminSession(targetWindow)')
    expect(`${front}\n${admin}`).not.toMatch(/(?:localStorage|sessionStorage)\.clear\(\)/)
    expect(`${front}\n${admin}`).toContain('reloadOnReset: true')
  })
})
