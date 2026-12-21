import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  isPreviewPublished,
  portfolioProjects,
} from '../apps/portfolio/src/data/projects.js'
import { validateProjects } from '../apps/portfolio/src/data/validateProjects.js'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function getNpmInvocation(args) {
  const npmCli = process.env.npm_execpath
  if (npmCli && existsSync(npmCli)) {
    return {
      command: process.execPath,
      args: [npmCli, ...args],
    }
  }

  if (process.platform === 'win32') {
    const safeArguments = args.every((argument) => /^[a-zA-Z0-9@/_.:=+-]+$/.test(argument))
    if (!safeArguments) {
      throw new Error('[dev] Refusing to run npm with unsafe arguments.')
    }
    return {
      command: process.env.ComSpec ?? 'cmd.exe',
      args: ['/d', '/s', '/c', `npm ${args.join(' ')}`],
    }
  }

  return {
    command: 'npm',
    args,
  }
}

function readPackageName(workspaceDirectory, label) {
  const packageFile = resolve(workspaceDirectory, 'package.json')
  if (!existsSync(packageFile)) {
    throw new Error(`${label} package.json is missing: ${packageFile}`)
  }

  const packageJson = JSON.parse(readFileSync(packageFile, 'utf8'))
  if (typeof packageJson.name !== 'string' || packageJson.name.length === 0) {
    throw new Error(`${label} package name is missing: ${packageFile}`)
  }
  return packageJson.name
}

export function getDevBuildTargets({
  workspaceRoot = repoRoot,
  projects = portfolioProjects,
} = {}) {
  validateProjects(projects)
  const root = resolve(workspaceRoot)
  const targets = [
    {
      label: 'mock runtime',
      workspace: readPackageName(resolve(root, 'packages/mock-runtime'), 'Mock runtime'),
      outputDirectory: resolve(root, 'packages/mock-runtime/dist'),
    },
  ]

  for (const project of projects) {
    for (const side of ['front', 'admin']) {
      if (!isPreviewPublished(project, side)) {
        continue
      }
      targets.push({
        label: `${project.slug} ${side}`,
        workspace: readPackageName(
          resolve(root, 'demos', project.slug, side),
          `${project.slug} ${side}`,
        ),
        outputDirectory: resolve(root, 'demos', project.slug, side, 'dist'),
      })
    }
  }
  return targets
}

export function buildDevPreviews({
  workspaceRoot = repoRoot,
  projects = portfolioProjects,
  log = console.log,
  run = spawnSync,
} = {}) {
  const targets = getDevBuildTargets({ workspaceRoot, projects })

  for (const target of targets) {
    log(`[dev] Building ${target.label} before starting the portfolio server...`)
    const invocation = getNpmInvocation(['run', 'build', '--workspace', target.workspace])
    const result = run(invocation.command, invocation.args, {
      cwd: resolve(workspaceRoot),
      stdio: 'inherit',
      shell: false,
    })

    if (result.error) {
      throw new Error(`[dev] Could not start the ${target.label} build: ${result.error.message}`)
    }
    if (result.status !== 0) {
      throw new Error(
        `[dev] Build failed for ${target.label} (exit code ${result.status ?? 'unknown'}). The portfolio server was not started.`,
      )
    }
    if (
      !existsSync(resolve(target.outputDirectory, 'index.html')) &&
      target.label !== 'mock runtime'
    ) {
      throw new Error(
        `[dev] Build finished for ${target.label}, but ${resolve(target.outputDirectory, 'index.html')} is missing.`,
      )
    }
  }

  return targets
}

function readOptionValue(args, index, option) {
  const current = args[index]
  if (current.includes('=')) {
    return current.slice(current.indexOf('=') + 1)
  }
  const value = args[index + 1]
  if (!value || value.startsWith('--')) {
    throw new Error(`[dev] ${option} requires a value.`)
  }
  return value
}

export function parseDevServerArgs(args) {
  const server = {}

  for (let index = 0; index < args.length; index += 1) {
    const option = args[index].split('=')[0]
    if (option === '--host') {
      const value = args[index].includes('=')
        ? readOptionValue(args, index, option)
        : args[index + 1] && !args[index + 1].startsWith('--')
          ? args[++index]
          : true
      server.host = value
      continue
    }
    if (option === '--port') {
      const value = readOptionValue(args, index, option)
      if (!args[index].includes('=')) {
        index += 1
      }
      const port = Number(value)
      if (!Number.isInteger(port) || port < 0 || port > 65535) {
        throw new Error(`[dev] Invalid port: ${value}`)
      }
      server.port = port
      continue
    }
    if (args[index] === '--strictPort') {
      server.strictPort = true
      continue
    }
    throw new Error(
      `[dev] Unsupported Vite option: ${args[index]}. Supported options are --host, --port, and --strictPort.`,
    )
  }

  return server
}

function printUsage() {
  console.log('Usage: npm run dev -- [--host [host]] [--port <port>] [--strictPort]')
}

async function startPortfolioServer(serverOptions) {
  const { createServer } = await import('vite')
  const portfolioRoot = resolve(repoRoot, 'apps/portfolio')
  const server = await createServer({
    root: portfolioRoot,
    configFile: resolve(portfolioRoot, 'vite.config.js'),
    server: serverOptions,
  })
  await server.listen()
  return server
}

function installShutdownHandlers(server) {
  let closing = false

  const shutdown = async () => {
    if (closing) {
      return
    }
    closing = true
    try {
      await server.close()
    } catch (error) {
      console.error(
        `[dev] Failed to close the portfolio server cleanly: ${error instanceof Error ? error.message : error}`,
      )
      process.exitCode = 1
    }
  }

  process.once('SIGINT', () => {
    void shutdown()
  })
  process.once('SIGTERM', () => {
    void shutdown()
  })
}

export async function runDevWorkspace({
  args = process.argv.slice(2),
  workspaceRoot = repoRoot,
  projects = portfolioProjects,
} = {}) {
  if (args.includes('--help') || args.includes('-h')) {
    printUsage()
    return null
  }

  const serverOptions = parseDevServerArgs(args)
  buildDevPreviews({ workspaceRoot, projects })

  try {
    const server = await startPortfolioServer(serverOptions)
    installShutdownHandlers(server)
    return server
  } catch (error) {
    throw new Error(
      `[dev] Portfolio dev server failed to start: ${error instanceof Error ? error.message : error}`,
      { cause: error },
    )
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runDevWorkspace().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
