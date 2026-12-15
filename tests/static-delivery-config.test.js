import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('static delivery configuration', () => {
  it('declares a static-assets-only Worker with SPA fallback', () => {
    const config = JSON.parse(
      readFileSync(resolve('wrangler.jsonc'), 'utf8'),
    )

    expect(config.name).toBe('vibecoding-wiki')
    expect(config.assets).toEqual({
      directory: './dist',
      not_found_handling: 'single-page-application',
    })
    expect(config).not.toHaveProperty('main')
  })

  it('documents the same Worker and production branch used for release', () => {
    const release = readFileSync(
      resolve('docs/release-and-rollback.md'),
      'utf8',
    )

    expect(release).toContain('`vibecoding-wiki`')
    expect(release).toContain('`prd`')
    expect(release).toContain('`test`')
    expect(release).toContain('`./dist`')
    expect(release).toContain('SPA navigation fallback')
    expect(release).toContain('Version History')
  })
})
