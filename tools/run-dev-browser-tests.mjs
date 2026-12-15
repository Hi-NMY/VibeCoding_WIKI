import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function findAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.unref()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = typeof address === 'object' && address ? address.port : null
      probe.close((error) => {
        if (error) {
          reject(error)
        } else {
          resolve(port)
        }
      })
    })
  })
}

async function main() {
  let port
  do {
    port = await findAvailablePort()
  } while (port === 10011)

  const playwrightCli = resolve(repoRoot, 'node_modules/@playwright/test/cli.js')
  const child = spawn(
    process.execPath,
    [
      playwrightCli,
      'test',
      '--config',
      'tests/browser/dev.playwright.config.js',
      ...process.argv.slice(2),
    ],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        PET_TOY_DEV_PORT: String(port),
      },
      stdio: 'inherit',
      shell: false,
    },
  )

  const result = await new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code, signal) => resolve({ code, signal }))
  })
  if (result.code) {
    process.exitCode = result.code
  } else if (result.signal) {
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
