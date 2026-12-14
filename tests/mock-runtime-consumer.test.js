import { expect, it } from 'vitest'

import {
  installMockRuntime,
  resetMockState,
} from '@vibe-coding-wiki/mock-runtime'

it('supports the documented workspace consumer import', async () => {
  const runtime = installMockRuntime({
    seed: { ready: true },
    handlers: [
      {
        method: 'GET',
        path: '/health',
        handle: ({ state }) => ({ body: state }),
      },
    ],
  })

  resetMockState(runtime)
  expect(await (await fetch('/health')).json()).toEqual({ ready: true })
  runtime.uninstall()
})
