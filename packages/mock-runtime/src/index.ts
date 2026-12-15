export type MockMethod =
  | 'GET'
  | 'POST'
  | 'PUT'
  | 'PATCH'
  | 'DELETE'
  | 'HEAD'
  | 'OPTIONS'

export interface MockHandlerContext<TState extends Record<string, unknown>> {
  request: Request
  state: TState
  url: URL
}

export interface MockHandler<TState extends Record<string, unknown> = Record<string, unknown>> {
  method: MockMethod | Lowercase<MockMethod>
  path: string
  handle: (
    context: MockHandlerContext<TState>,
  ) => Response | MockResponse | void | Promise<Response | MockResponse | void>
}

export interface MockResponse {
  status?: number
  body?: unknown
  headers?: HeadersInit
}

export interface InstallMockRuntimeOptions<TState extends Record<string, unknown>> {
  handlers: MockHandler<TState>[]
  seed?: TState
}

export interface MockRuntime<TState extends Record<string, unknown>> {
  reset: () => void
  getState: () => TState
  uninstall: () => void
}

const runtimes = new WeakSet<object>()
let activeRuntime: MockRuntime<Record<string, unknown>> | null = null

function cloneState<TState extends Record<string, unknown>>(state: TState): TState {
  return structuredClone(state)
}

function toResponse(result: Response | MockResponse | void): Response {
  if (result instanceof Response) {
    return result
  }

  if (!result) {
    return new Response(JSON.stringify({ message: 'Mock handler not found' }), {
      status: 404,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }

  const body = result.body
  const headers = new Headers(result.headers)
  if (!headers.has('content-type') && body !== undefined) {
    headers.set('content-type', 'application/json; charset=utf-8')
  }

  return new Response(body === undefined ? null : JSON.stringify(body), {
    status: result.status ?? 200,
    headers,
  })
}

export function installMockRuntime<TState extends Record<string, unknown>>(
  options: InstallMockRuntimeOptions<TState>,
): MockRuntime<TState> {
  const initialSeed = cloneState(options.seed ?? ({} as TState))
  let state = cloneState(initialSeed)
  const previousFetch = globalThis.fetch

  const runtime: MockRuntime<TState> = {
    reset() {
      state = cloneState(initialSeed)
    },
    getState() {
      return state
    },
    uninstall() {
      if (!runtimes.has(runtime)) {
        return
      }
      runtimes.delete(runtime)
      globalThis.fetch = previousFetch
      if (activeRuntime === runtime) {
        activeRuntime = null
      }
    },
  }

  const interceptedFetch: typeof fetch = async (input, init) => {
    const requestUrl =
      typeof input === 'string'
        ? new URL(input, 'http://mock-runtime.local').toString()
        : input instanceof URL
          ? input.toString()
          : input.url
    const request =
      input instanceof Request && init === undefined
        ? input
        : new Request(requestUrl, init)
    const url = new URL(request.url)
    const method = request.method.toUpperCase()
    const handler = options.handlers.find(
      (candidate) =>
        candidate.method.toUpperCase() === method && candidate.path === url.pathname,
    )

    if (!handler) {
      return toResponse()
    }

    const result = await handler.handle({ request, state, url })
    return toResponse(result)
  }

  runtimes.add(runtime)
  globalThis.fetch = interceptedFetch
  activeRuntime = runtime as MockRuntime<Record<string, unknown>>
  return runtime
}

export function resetMockState(
  runtime: MockRuntime<Record<string, unknown>> | null = activeRuntime,
): void {
  runtime?.reset()
}
