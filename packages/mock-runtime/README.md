# @vibe-coding-wiki/mock-runtime

The mock runtime intercepts `fetch` in the current browser or Node.js context. It
does not depend on the Vite development server and can remain active in a static
production build.

Each demonstration owns its handlers and seed state. Do not put project-specific
fixtures in this package.

```js
import {
  installMockRuntime,
  resetMockState,
} from '@vibe-coding-wiki/mock-runtime'

const runtime = installMockRuntime({
  seed: { products: [] },
  handlers: [
    {
      method: 'GET',
      path: '/api/products',
      handle: ({ state }) => ({
        body: { data: state.products },
      }),
    },
  ],
})

resetMockState(runtime)
runtime.uninstall()
```

Place demo-owned handlers and seed records under `demos/<project>/<side>/src/mock`.
Installing another runtime does not share mutable state with the previous runtime.
Call `uninstall()` when a demonstration is destroyed.

Handlers may use path parameters such as `/api/products/:productId`. Matched
values are available as `params` in the handler context.

For a demo that must survive navigation and refresh, provide a Web Storage
compatible object and an isolated key:

```js
const runtime = installMockRuntime({
  seed,
  handlers,
  storage: window.sessionStorage,
  persistenceKey: 'pet-toy-store-demo:front:v1',
})
```

The runtime persists handler mutations and restores the initial seed on
`reset()`. A portfolio host can connect the reset contract with
`installPreviewResetBridge({ runtime, projectSlug, side, reloadOnReset: true })`.

When a demonstration also owns authentication state, pass a scoped
`clearSession` callback. The bridge runs it after `runtime.reset()` and before
posting the acknowledgement. A successful reset reloads after the
acknowledgement; a cleanup failure acknowledges `ok: false` and does not reload.
