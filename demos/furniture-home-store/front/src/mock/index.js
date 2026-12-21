import {
  installMockRuntime,
  installPreviewResetBridge,
} from '@vibe-coding-wiki/mock-runtime'

import { COMPARE_STORAGE_KEY } from '@/lib/product-compare'
import { clearAuthSession } from '@/services/auth-session'
import pinia from '@/store'
import { useCommerceStore } from '@/store/modules/commerce'
import { createDemoSeed, FRONT_STATE_STORAGE_KEY } from './data'
import { createFrontHandlers } from './handlers'

export function clearFrontPreviewSession(targetWindow = window) {
  useCommerceStore(pinia).logout()
  clearAuthSession(targetWindow)
  targetWindow.sessionStorage.removeItem(COMPARE_STORAGE_KEY)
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
    handlers: createFrontHandlers(),
    storage,
    persistenceKey: FRONT_STATE_STORAGE_KEY,
  })
  const bridge = installPreviewResetBridge({
    runtime,
    projectSlug: 'furniture-home-store',
    side: 'front',
    target: targetWindow,
    clearSession() {
      clearFrontPreviewSession(targetWindow)
    },
    reloadOnReset: true,
  })
  return { runtime, bridge }
}
