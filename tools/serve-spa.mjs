import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function safePath(root, pathname) {
  const candidate = resolve(root, `.${decodeURIComponent(pathname)}`)
  const relativePath = relative(root, candidate)
  if (relativePath.startsWith('..') || isAbsolute(relativePath)) {
    return null
  }
  return candidate
}

function sendFile(request, response, filePath) {
  const headers = {
    'content-type': MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    'cache-control': 'no-cache',
  }
  response.writeHead(200, headers)
  if (request.method === 'HEAD') {
    response.end()
    return
  }
  createReadStream(filePath).pipe(response)
}

export function createStaticServer({ distDir }) {
  const root = resolve(distDir)
  const entryDocument = resolve(root, 'index.html')

  if (!existsSync(entryDocument)) {
    throw new Error(`Static entry document is missing: ${entryDocument}`)
  }

  return createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost')
    const requestedPath = safePath(root, url.pathname)

    if (!requestedPath) {
      response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
      response.end('Bad request')
      return
    }

    if (existsSync(requestedPath) && statSync(requestedPath).isFile()) {
      sendFile(request, response, requestedPath)
      return
    }

    const nestedEntry = resolve(requestedPath, 'index.html')
    if (
      existsSync(requestedPath) &&
      statSync(requestedPath).isDirectory() &&
      existsSync(nestedEntry) &&
      statSync(nestedEntry).isFile()
    ) {
      sendFile(request, response, nestedEntry)
      return
    }

    if (url.pathname === '/' || extname(url.pathname) === '') {
      sendFile(request, response, entryDocument)
      return
    }

    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    response.end('Static asset not found')
  })
}

function runCli() {
  const defaultRoot = resolve(fileURLToPath(new URL('..', import.meta.url)), 'dist')
  const distArgIndex = process.argv.indexOf('--dist')
  const portArgIndex = process.argv.indexOf('--port')
  const distDir = distArgIndex >= 0 ? process.argv[distArgIndex + 1] : defaultRoot
  const port = Number(
    portArgIndex >= 0 ? process.argv[portArgIndex + 1] : process.env.PORT ?? 4173,
  )

  const server = createStaticServer({ distDir })
  server.listen(port, '127.0.0.1', () => {
    console.log(`Static preview: http://127.0.0.1:${port}`)
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    runCli()
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
