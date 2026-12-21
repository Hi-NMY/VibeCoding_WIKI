import {
  installMockRuntime,
  installPreviewResetBridge,
} from '@vibe-coding-wiki/mock-runtime'

import { clearAdminSession } from '@/services/auth-session'
import pinia from '@/store'
import { useAdminAuthStore } from '@/store/modules/auth'
import { ADMIN_STATE_STORAGE_KEY, createDemoSeed } from './data'
import { createAdminHandlers } from './handlers'

export function clearAdminPreviewSession(targetWindow = window) {
  useAdminAuthStore(pinia).logoutLocal()
  clearAdminSession(targetWindow)
}

export function installDemoMockRuntime(targetWindow = window) {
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
    persistenceKey: ADMIN_STATE_STORAGE_KEY,
  })
  const bridge = installPreviewResetBridge({
    runtime,
    projectSlug: 'furniture-home-store',
    side: 'admin',
    target: targetWindow,
    clearSession() {
      clearAdminPreviewSession(targetWindow)
    },
    reloadOnReset: true,
  })
  return { runtime, bridge }
}
