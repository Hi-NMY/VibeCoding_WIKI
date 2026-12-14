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
