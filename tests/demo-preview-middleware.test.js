import { createServer, request as httpRequest } from 'node:http'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createDemoPreviewMiddleware } from '../tools/demo-preview-middleware.mjs'

const roots = []
const servers = []

function createFixture() {
  const root = mkdtempSync(join(tmpdir(), 'vibe-demo-preview-'))
  roots.push(root)
  return root
}

async function startFixtureServer(root) {
  const middleware = createDemoPreviewMiddleware({
    workspaceRoot: root,
    logger: { warn() {} },
  })
  const server = createServer((request, response) => {
    middleware(request, response, () => {
      response.writeHead(200, { 'content-type': 'text/html' })
      response.end('<div id="portfolio"></div>')
    })
  })
  servers.push(server)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${server.address().port}`
}

function rawRequest(origin, path) {
  const url = new URL(origin)
  return new Promise((resolve, reject) => {
    const request = httpRequest(
      {
        hostname: url.hostname,
        port: url.port,
        path,
      },
      (response) => {
        const chunks = []
        response.on('data', (chunk) => chunks.push(chunk))
        response.on('end', () => {
          resolve({
            status: response.statusCode,
            text: Buffer.concat(chunks).toString('utf8'),
          })
        })
      },
    )
    request.on('error', reject)
    request.end()
  })
}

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
    if (!root.startsWith(join(tmpdir(), 'vibe-demo-preview-'))) {
      throw new Error(`Refusing to remove unexpected fixture path: ${root}`)
    }
    rmSync(root, { recursive: true, force: true })
  }
})

describe('portfolio demo preview middleware', () => {
  it('serves manifest entry HTML and built resources with accurate content types', async () => {
    const root = createFixture()
    const output = join(root, 'demos/pet-toy-store/admin/dist')
    mkdirSync(join(output, 'assets/fonts'), { recursive: true })
    writeFileSync(join(output, 'index.html'), '<div id="pet-admin"></div>')
    writeFileSync(join(output, 'assets/app.js'), 'console.log("pet-admin")')
    writeFileSync(join(output, 'assets/app.css'), 'body{color:#123456}')
    writeFileSync(join(output, 'assets/fonts/app.woff2'), 'font-bytes')
    writeFileSync(join(output, 'assets/logo.webp'), 'image-bytes')
    writeFileSync(join(root, 'secret.txt'), 'must-not-leak')

    const origin = await startFixtureServer(root)
    const responses = await Promise.all([
      fetch(`${origin}/demos/pet-toy-store/admin/?portfolioSide=admin`),
      fetch(`${origin}/demos/pet-toy-store/admin/assets/app.js`),
      fetch(`${origin}/demos/pet-toy-store/admin/assets/app.css`),
      fetch(`${origin}/demos/pet-toy-store/admin/assets/fonts/app.woff2`),
      fetch(`${origin}/demos/pet-toy-store/admin/assets/logo.webp`),
    ])

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200, 200, 200])
    expect(responses[0].headers.get('content-type')).toContain('text/html')
    expect(responses[0].headers.get('content-type')).toContain('charset=utf-8')
    expect(responses[1].headers.get('content-type')).toContain('javascript')
    expect(responses[2].headers.get('content-type')).toContain('text/css')
    expect(responses[3].headers.get('content-type')).toBe('font/woff2')
    expect(responses[4].headers.get('content-type')).toBe('image/webp')
    expect(await responses[0].text()).toContain('pet-admin')

    const traversal = await rawRequest(
      origin,
      '/demos/pet-toy-store/admin/%2e%2e/%2e%2e/%2e%2e/secret.txt',
    )
    expect(traversal.status).toBe(400)
    expect(traversal.text).not.toContain('must-not-leak')
  })

  it('reports a missing demo build instead of falling through to the portfolio SPA', async () => {
    const root = createFixture()
    const origin = await startFixtureServer(root)

    const response = await fetch(`${origin}/demos/pet-toy-store/front/`)

    expect(response.status).toBe(503)
    expect(await response.text()).toContain('Demo preview build is missing')
    expect(await (await fetch(`${origin}/demos/pet-toy-store/front/`)).text()).toContain(
      'npm run dev',
    )
  })

  it('redirects a bare side path back to the manifest trailing-slash entry', async () => {
    const root = createFixture()
    const output = join(root, 'demos/pet-toy-store/front/dist')
    mkdirSync(output, { recursive: true })
    writeFileSync(join(output, 'index.html'), '<div id="pet-front"></div>')

    const origin = await startFixtureServer(root)
    const response = await fetch(`${origin}/demos/pet-toy-store/front`, {
      redirect: 'manual',
    })

    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe('/demos/pet-toy-store/front/')
  })
})
