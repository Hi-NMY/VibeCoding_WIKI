import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const [command, slug, side, ...extraArgs] = process.argv.slice(2)

if (!['dev', 'build'].includes(command)) {
  console.error('Usage: node tools/run-demo.mjs <dev|build> <project> <front|admin>')
  process.exit(1)
}

if (!slug || !['front', 'admin'].includes(side)) {
  console.error('Usage: npm run <dev:demo|build:demo> -- <project> <front|admin>')
  process.exit(1)
}

const workspace = resolve('demos', slug, side)
if (!existsSync(resolve(workspace, 'package.json'))) {
  console.error(`Demo workspace is not available: ${workspace}`)
  process.exit(1)
}

const executable = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const result = spawnSync(
  executable,
  ['run', command, '--workspace', workspace, '--', ...extraArgs],
  { stdio: 'inherit', shell: false },
)

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
process.exit(result.status ?? 1)
