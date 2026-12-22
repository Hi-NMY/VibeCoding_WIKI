import {
  installMockRuntime,
  installPreviewResetBridge,
} from '@vibe-coding-wiki/mock-runtime'

import { clearCustomerAuthStorage } from '../services/auth-session.js'
import { STATE_KEY } from '../store/constants.js'
import { createDemoSeed } from './data.js'
import { createFrontHandlers } from './handlers.js'

export function clearFrontPreviewSession(targetWindow = window) {
  clearCustomerAuthStorage(targetWindow)
}

export function installDemoMockRuntime(
  targetWindow = window,
  { clearMemorySession } = {},
) {
  let storage
  try {
    storage = targetWindow.sessionStorage
  } catch {
    storage = undefined
  }
  const runtime = installMockRuntime({
    seed: createDemoSeed(),
    handlers: createFrontHandlers(),
    storage,
    persistenceKey: STATE_KEY,
  })
  const bridge = installPreviewResetBridge({
    runtime,
    projectSlug: 'mens-formalwear-store',
    side: 'front',
    target: targetWindow,
    clearSession() {
      if (clearMemorySession) {
        clearMemorySession()
      }
      clearFrontPreviewSession(targetWindow)
    },
    reloadOnReset: true,
  })
  return { runtime, bridge }
}
