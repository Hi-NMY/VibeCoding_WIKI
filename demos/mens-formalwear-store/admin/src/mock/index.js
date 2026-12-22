import {
  installMockRuntime,
  installPreviewResetBridge,
} from '@vibe-coding-wiki/mock-runtime'

import { clearAdminAuthStorage } from '../services/auth-session.js'
import { STATE_KEY } from '../store/constants.js'
import { createDemoSeed } from './data.js'
import { createAdminHandlers } from './handlers.js'

export function clearAdminPreviewSession(targetWindow = window) {
  clearAdminAuthStorage(targetWindow)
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
    handlers: createAdminHandlers(),
    storage,
    persistenceKey: STATE_KEY,
  })
  const bridge = installPreviewResetBridge({
    runtime,
    projectSlug: 'mens-formalwear-store',
    side: 'admin',
    target: targetWindow,
    clearSession() {
      if (clearMemorySession) {
        clearMemorySession()
      }
      clearAdminPreviewSession(targetWindow)
    },
    reloadOnReset: true,
  })
  return { runtime, bridge }
}
