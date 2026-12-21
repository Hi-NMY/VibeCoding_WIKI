export type MockMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS'

export interface MockHandlerContext<TState extends Record<string, unknown>> {
  request: Request
  state: TState
  url: URL
  params: Record<string, string>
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
  storage?: MockStorage
  persistenceKey?: string
}

export interface MockStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem?: (key: string) => void
}

export interface MockRuntime<TState extends Record<string, unknown>> {
  reset: () => void
  getState: () => TState
  uninstall: () => void
}

export interface InstallPreviewResetBridgeOptions<TState extends Record<string, unknown>> {
  runtime: MockRuntime<TState>
  projectSlug: string
  side: 'front' | 'admin'
  target?: PreviewMessageWindow
  clearSession?: () => void | Promise<void>
  reloadOnReset?: boolean
}

export interface PreviewMessageWindow {
  addEventListener: (
    type: 'message',
    listener: (event: { data: unknown; source: unknown }) => void,
  ) => void
  removeEventListener: (
    type: 'message',
    listener: (event: { data: unknown; source: unknown }) => void,
  ) => void
  parent: { postMessage: (message: unknown, targetOrigin: string) => void }
  location: { reload: () => void }
  setTimeout: (callback: () => void, timeout: number) => unknown
}

export interface PreviewResetBridge {
  uninstall: () => void
}

export interface PreviewReadyRouter {
  isReady: () => Promise<unknown>
  onError?: (listener: (error: unknown) => void) => (() => void) | void
}

export interface PreviewLifecycleWindow {
  location: { href: string }
  parent: { postMessage: (message: unknown, targetOrigin: string) => void }
  setTimeout: (callback: () => void, timeout: number) => unknown
  requestAnimationFrame?: (callback: () => void) => unknown
  cancelAnimationFrame?: (handle: number) => void
}

export interface AnnouncePreviewReadyOptions {
  projectSlug: string
  side: 'front' | 'admin'
  router?: PreviewReadyRouter
  target?: PreviewLifecycleWindow
}

const runtimes = new WeakSet<object>()
const mockFetchOwners = new WeakMap<typeof fetch, MockRuntime<Record<string, unknown>>>()
let activeRuntime: MockRuntime<Record<string, unknown>> | null = null

function cloneState<TState extends Record<string, unknown>>(state: TState): TState {
  return structuredClone(state)
}

function matchHandlerPath(pattern: string, pathname: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean)
  const pathParts = pathname.split('/').filter(Boolean)
  if (patternParts.length !== pathParts.length) {
    return null
  }

  const params: Record<string, string> = {}
  for (let index = 0; index < patternParts.length; index += 1) {
    const expected = patternParts[index]
    const actual = pathParts[index]
    if (expected.startsWith(':')) {
      params[expected.slice(1)] = decodeURIComponent(actual)
      continue
    }
    if (expected !== actual) {
      return null
    }
  }
  return params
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
  const persistenceKey = options.persistenceKey
  const storage = options.storage

  function readPersistedState(): TState | null {
    if (!persistenceKey || !storage) {
      return null
    }
    try {
      const persisted = storage.getItem(persistenceKey)
      if (!persisted) {
        return null
      }
      const parsed = JSON.parse(persisted)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as TState)
        : null
    } catch {
      return null
    }
  }

  function persistState(): void {
    if (!persistenceKey || !storage) {
      return
    }
    try {
      storage.setItem(persistenceKey, JSON.stringify(state))
    } catch {
      // Browsers may reject storage writes in private or restricted contexts.
    }
  }

  let state = readPersistedState() ?? cloneState(initialSeed)
  const previousFetch = globalThis.fetch
  const previousMockRuntime = mockFetchOwners.get(previousFetch) ?? null

  const runtime: MockRuntime<TState> = {
    reset() {
      state = cloneState(initialSeed)
      persistState()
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
      input instanceof Request && init === undefined ? input : new Request(requestUrl, init)
    const url = new URL(request.url)
    const method = request.method.toUpperCase()
    let handler: MockHandler<TState> | undefined
    let params: Record<string, string> = {}
    for (const candidate of options.handlers) {
      if (candidate.method.toUpperCase() !== method) {
        continue
      }
      const matched = matchHandlerPath(candidate.path, url.pathname)
      if (matched) {
        handler = candidate
        params = matched
        break
      }
    }

    if (!handler) {
      if (previousMockRuntime) {
        return previousFetch(input, init)
      }
      return toResponse()
    }

    const result = await handler.handle({ request, state, url, params })
    persistState()
    return toResponse(result)
  }

  runtimes.add(runtime)
  mockFetchOwners.set(interceptedFetch, runtime as MockRuntime<Record<string, unknown>>)
  globalThis.fetch = interceptedFetch
  activeRuntime = runtime as MockRuntime<Record<string, unknown>>
  return runtime
}

export function resetMockState(
  runtime: MockRuntime<Record<string, unknown>> | null = activeRuntime,
): void {
  runtime?.reset()
}

export function installPreviewResetBridge<TState extends Record<string, unknown>>(
  options: InstallPreviewResetBridgeOptions<TState>,
): PreviewResetBridge {
  const target =
    options.target ?? (globalThis.window as unknown as PreviewMessageWindow | undefined)
  if (!target) {
    return { uninstall() {} }
  }

  const handleMessage = async (event: { data: unknown; source: unknown }) => {
    if (event.source !== target.parent || !event.data || typeof event.data !== 'object') {
      return
    }
    const message = event.data as Record<string, unknown>
    if (
      message.type !== 'portfolio:preview:reset' ||
      message.version !== 1 ||
      message.projectSlug !== options.projectSlug ||
      message.side !== options.side ||
      typeof message.requestId !== 'string' ||
      message.requestId.length === 0
    ) {
      return
    }

    let ok = true
    let detail = ''
    try {
      options.runtime.reset()
      if (options.clearSession) {
        await options.clearSession()
      }
    } catch (error) {
      ok = false
      detail = error instanceof Error ? error.message : 'Preview state reset failed'
    }

    target.parent.postMessage(
      {
        type: 'portfolio:preview:reset-ack',
        version: 1,
        requestId: message.requestId,
        projectSlug: options.projectSlug,
        side: options.side,
        ok,
        message: detail,
      },
      '*',
    )

    if (ok && options.reloadOnReset) {
      target.setTimeout(() => target.location.reload(), 0)
    }
  }

  target.addEventListener('message', handleMessage)
  return {
    uninstall() {
      target.removeEventListener('message', handleMessage)
    },
  }
}

export function announcePreviewReadyWhenSettled(options: AnnouncePreviewReadyOptions): () => void {
  const target =
    options.target ?? (globalThis.window as unknown as PreviewLifecycleWindow | undefined)
  if (!target) {
    return () => {}
  }

  let url: URL
  try {
    url = new URL(target.location.href)
  } catch {
    return () => {}
  }
  const requestId = url.searchParams.get('previewRequest')
  if (
    !requestId ||
    url.searchParams.get('previewProtocol') !== '1' ||
    url.searchParams.get('portfolioProject') !== options.projectSlug ||
    url.searchParams.get('portfolioSide') !== options.side
  ) {
    return () => {}
  }

  let disposed = false
  let firstFrame: unknown
  let secondFrame: unknown
  const scheduleFrame =
    target.requestAnimationFrame?.bind(target) ??
    ((callback: () => void) => target.setTimeout(callback, 0))

  const post = (message: Record<string, unknown>) => {
    if (!disposed) {
      target.parent.postMessage(
        {
          version: 1,
          projectSlug: options.projectSlug,
          side: options.side,
          requestId,
          ...message,
        },
        '*',
      )
    }
  }

  const removeErrorListener = options.router?.onError?.((error) => {
    const detail =
      error instanceof Error && error.message
        ? error.message
        : 'Demonstration startup failed before its first usable frame.'
    post({ type: 'portfolio:preview:runtime-error', message: detail })
  })

  Promise.resolve(options.router?.isReady?.() ?? true).then(
    () => {
      if (disposed) {
        return
      }
      firstFrame = scheduleFrame(() => {
        secondFrame = scheduleFrame(() => post({ type: 'portfolio:preview:ready' }))
      })
    },
    (error) => {
      const detail =
        error instanceof Error && error.message
          ? error.message
          : 'Demonstration startup failed before its initial route resolved.'
      post({ type: 'portfolio:preview:runtime-error', message: detail })
    },
  )

  return () => {
    disposed = true
    if (typeof removeErrorListener === 'function') {
      removeErrorListener()
    }
    if (firstFrame !== undefined && target.cancelAnimationFrame) {
      target.cancelAnimationFrame(firstFrame as number)
    }
    if (secondFrame !== undefined && target.cancelAnimationFrame) {
      target.cancelAnimationFrame(secondFrame as number)
    }
  }
}
