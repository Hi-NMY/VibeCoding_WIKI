import { describe, expect, it, vi } from 'vitest'

import {
  buildDevPreviews,
  getDevBuildTargets,
  parseDevServerArgs,
} from '../tools/dev-workspace.mjs'

describe('root development workflow', () => {
  it('builds the shared runtime before every published demo side', () => {
    const targets = getDevBuildTargets()

    expect(targets.map((target) => target.workspace)).toEqual([
      '@vibe-coding-wiki/mock-runtime',
      '@vibe-coding-wiki/furniture-home-store-front',
      '@vibe-coding-wiki/furniture-home-store-admin',
      '@vibe-coding-wiki/mens-formalwear-store-front',
      '@vibe-coding-wiki/mens-formalwear-store-admin',
      '@vibe-coding-wiki/pet-toy-store-front',
      '@vibe-coding-wiki/pet-toy-store-admin',
    ])
  })

  it('aborts before the portfolio server if a prerequisite build fails', () => {
    const run = vi.fn().mockReturnValueOnce({ status: 0 }).mockReturnValueOnce({ status: 7 })
    const log = vi.fn()

    expect(() => buildDevPreviews({ run, log })).toThrow(
      'Build failed for furniture-home-store front',
    )
    expect(run).toHaveBeenCalledTimes(2)
  })

  it('forwards the strict development port options used by the browser regression', () => {
    expect(parseDevServerArgs(['--host', '127.0.0.1', '--port', '4321', '--strictPort'])).toEqual({
      host: '127.0.0.1',
      port: 4321,
      strictPort: true,
    })
  })
})
