import {
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  statSync,
} from 'node:fs'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { getPreviewPublication, portfolioProjects } from '../apps/portfolio/src/data/projects.js'
import { validateProjects } from '../apps/portfolio/src/data/validateProjects.js'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function assertWithin(root, candidate, label) {
  const resolvedRoot = resolve(root)
  const resolvedCandidate = resolve(candidate)
  const relativePath = relative(resolvedRoot, resolvedCandidate)
  if (
    !relativePath ||
    relativePath.startsWith('..') ||
    isAbsolute(relativePath)
  ) {
    throw new Error(`${label} escapes workspace: ${candidate}`)
  }
  return resolvedCandidate
}

function ensureDirectory(path, label) {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`${label} is missing: ${path}`)
  }
}

export function collectWorkspaceBuild({
  workspaceRoot,
  outputDir,
  portfolioOutput,
  projects,
}) {
  validateProjects(projects)

  const root = resolve(workspaceRoot)
  const destination = assertWithin(root, outputDir, 'Build output')
  const portfolio = assertWithin(root, portfolioOutput, 'Portfolio output')

  ensureDirectory(portfolio, 'Portfolio build')
  if (!existsSync(resolve(portfolio, 'index.html'))) {
    throw new Error(`Portfolio output is missing index.html: ${portfolio}`)
  }

  const demoCopies = []
  const targets = new Set()

  for (const project of projects) {
    for (const side of ['front', 'admin']) {
      const preview = getPreviewPublication(project, side)
      if (!preview.available) {
        continue
      }

      const source = assertWithin(
        root,
        resolve(root, 'demos', project.slug, side, 'dist'),
        `${project.slug} ${side} build`,
      )
      ensureDirectory(source, `${project.slug} ${side} build`)

      const relativeTarget = preview.entryPath.replace(/^\/+|\/+$/g, '')
      const target = assertWithin(destination, resolve(destination, relativeTarget), `${project.slug} ${side} target`)
      if (targets.has(target)) {
        throw new Error(`Duplicate demo deployment target: ${relativeTarget}`)
      }
      targets.add(target)
      demoCopies.push({ source, target })
    }
  }

  rmSync(destination, { recursive: true, force: true })
  mkdirSync(destination, { recursive: true })
  cpSync(portfolio, destination, { recursive: true })

  for (const { source, target } of demoCopies) {
    mkdirSync(target, { recursive: true })
    cpSync(source, target, { recursive: true })
  }

  return {
    outputDir: destination,
    demoCount: demoCopies.length,
  }
}

function runCli() {
  const result = collectWorkspaceBuild({
    workspaceRoot: repoRoot,
    outputDir: resolve(repoRoot, 'dist'),
    portfolioOutput: resolve(repoRoot, 'apps/portfolio/dist'),
    projects: portfolioProjects,
  })
  console.log(
    `Collected portfolio and ${result.demoCount} demo build(s) into ${result.outputDir}`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    runCli()
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
