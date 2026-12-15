import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createStaticServer } from '../tools/serve-spa.mjs'

const roots = []
const servers = []

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise((resolve) => {
          server.close(resolve)
        }),
    ),
  )
  for (const root of roots.splice(0)) {
    if (!root.startsWith(join(tmpdir(), 'vibe-static-server-'))) {
      throw new Error(`Refusing to remove unexpected fixture path: ${root}`)
    }
    rmSync(root, { recursive: true, force: true })
  }
})

describe('static portfolio server', () => {
  it('serves root SPA routes and nested demo directory entries', async () => {
    const root = mkdtempSync(join(tmpdir(), 'vibe-static-server-'))
    roots.push(root)
    mkdirSync(join(root, 'demos/pet-toy-store/front'), { recursive: true })
    writeFileSync(join(root, 'index.html'), '<div id="portfolio"></div>')
    writeFileSync(
      join(root, 'demos/pet-toy-store/front/index.html'),
      '<div id="pet-toy"></div>',
    )

    const server = createStaticServer({ distDir: root })
    servers.push(server)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address()
    const origin = `http://127.0.0.1:${port}`

    expect(await (await fetch(`${origin}/projects/pet-toy-store`)).text()).toContain(
      'portfolio',
    )
    expect(
      await (
        await fetch(`${origin}/demos/pet-toy-store/front/?portfolioProject=pet-toy-store`)
      ).text(),
    ).toContain('pet-toy')
  })
})
