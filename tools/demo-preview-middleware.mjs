import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'

import {
  getPreviewPublication,
  isPreviewPublished,
  portfolioProjects,
} from '../apps/portfolio/src/data/projects.js'
import { validateProjects } from '../apps/portfolio/src/data/validateProjects.js'

const MIME_TYPES = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.eot': 'application/vnd.ms-fontobject',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
}

function isWithin(root, candidate) {
  const relativePath = relative(root, candidate)
  return (
    relativePath === '' ||
    (relativePath !== '..' && !relativePath.startsWith(`..${sep}`) && !isAbsolute(relativePath))
  )
}

function getRawPathname(requestUrl) {
  if (!requestUrl?.startsWith('/')) {
    return null
  }
  const queryIndex = requestUrl.indexOf('?')
  const hashIndex = requestUrl.indexOf('#')
  const endIndex = [queryIndex, hashIndex]
    .filter((index) => index >= 0)
    .reduce((current, index) => Math.min(current, index), requestUrl.length)
  return requestUrl.slice(0, endIndex)
}

function sendText(response, status, message, { head = false } = {}) {
  const body = Buffer.from(message)
  response.writeHead(status, {
    'content-type': 'text/plain; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store',
  })
  response.end(head ? undefined : body)
}

function sendFile(request, response, filePath, stats) {
  const stream = createReadStream(filePath)
  stream.on('error', () => {
    if (!response.headersSent) {
      sendText(response, 500, 'Demo preview file could not be read.')
    } else {
      response.destroy()
    }
  })
  response.writeHead(200, {
    'content-type': MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    'content-length': stats.size,
    'cache-control': 'no-cache',
  })
  if (request.method === 'HEAD') {
    stream.destroy()
    response.end()
    return
  }
  stream.pipe(response)
}

function resolveRelativeFile(route, pathname) {
  let relativePath
  try {
    relativePath = decodeURIComponent(pathname.slice(route.entryPath.length))
  } catch {
    return null
  }

  if (relativePath === '' || relativePath.endsWith('/')) {
    relativePath += 'index.html'
  }

  if (relativePath.includes('\0') || relativePath.includes('\\') || relativePath.startsWith('/')) {
    return null
  }

  const candidate = resolve(route.distDir, relativePath)
  return isWithin(route.distDir, candidate) ? candidate : null
}

function routeBuildIsMissing(route) {
  const entryFile = resolve(route.distDir, 'index.html')
  return !existsSync(entryFile) || !statSync(entryFile).isFile()
}

function missingBuildMessage(route) {
  return [
    `Demo preview build is missing for ${route.projectSlug} ${route.side}.`,
    `Expected ${resolve(route.distDir, 'index.html')}.`,
    'Run "npm run dev" from the workspace root to build all available demos before starting the portfolio.',
  ].join('\n')
}

export function getDemoPreviewRoutes({ workspaceRoot, projects = portfolioProjects }) {
  validateProjects(projects)
  const root = resolve(workspaceRoot)

  return projects.flatMap((project) =>
    ['front', 'admin']
      .filter((side) => isPreviewPublished(project, side))
      .map((side) => {
        const preview = getPreviewPublication(project, side)
        return {
          entryPath: preview.entryPath,
          basePath: preview.entryPath.replace(/\/$/, ''),
          projectSlug: project.slug,
          side,
          distDir: resolve(root, 'demos', project.slug, side, 'dist'),
        }
      }),
  )
}

export function createDemoPreviewMiddleware({
  workspaceRoot,
  projects = portfolioProjects,
  logger = console,
}) {
  const routes = getDemoPreviewRoutes({ workspaceRoot, projects })
  const reportedMissingRoutes = new Set()

  for (const route of routes) {
    if (!routeBuildIsMissing(route)) {
      continue
    }
    reportedMissingRoutes.add(route)
    logger.warn?.(`[demo-preview] ${missingBuildMessage(route)}`)
  }

  return function demoPreviewMiddleware(request, response, next) {
    let url
    try {
      url = new URL(request.url ?? '/', 'http://localhost')
    } catch {
      next()
      return
    }

    const rawPathname = getRawPathname(request.url) ?? url.pathname
    const route = routes.find(
      (candidate) =>
        rawPathname === candidate.basePath || rawPathname.startsWith(candidate.entryPath),
    )
    if (!route) {
      next()
      return
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, {
        allow: 'GET, HEAD',
        'content-type': 'text/plain; charset=utf-8',
      })
      response.end('Demo previews only support GET and HEAD requests.')
      return
    }

    if (rawPathname === route.basePath) {
      response.writeHead(308, {
        location: `${route.entryPath}${url.search}`,
      })
      response.end()
      return
    }

    if (routeBuildIsMissing(route)) {
      if (!reportedMissingRoutes.has(route)) {
        reportedMissingRoutes.add(route)
        logger.warn?.(`[demo-preview] ${missingBuildMessage(route)}`)
      }
      sendText(response, 503, missingBuildMessage(route), {
        head: request.method === 'HEAD',
      })
      return
    }

    const requestedFile = resolveRelativeFile(route, rawPathname)
    if (!requestedFile) {
      sendText(response, 400, 'Invalid demo preview path.')
      return
    }

    if (!existsSync(requestedFile) || !statSync(requestedFile).isFile()) {
      sendText(response, 404, `Demo preview file not found: ${url.pathname}`, {
        head: request.method === 'HEAD',
      })
      return
    }

    const realDistDir = realpathSync(route.distDir)
    const realRequestedFile = realpathSync(requestedFile)
    if (!isWithin(realDistDir, realRequestedFile)) {
      sendText(response, 400, 'Invalid demo preview path.')
      return
    }

    sendFile(request, response, realRequestedFile, statSync(realRequestedFile))
  }
}

export function createDemoPreviewPlugin({ workspaceRoot }) {
  return {
    name: 'portfolio-demo-previews',
    configureServer(server) {
      server.middlewares.use(
        createDemoPreviewMiddleware({
          workspaceRoot,
          logger: server.config.logger,
        }),
      )
    },
  }
}
