import {
  installMockRuntime,
  installPreviewResetBridge,
} from '@vibe-coding-wiki/mock-runtime'

import pinia from '@/store'
import { useAuthStore } from '@/store/modules/auth'
import { clearAuthSession } from '@/utils/auth'
import { createDemoSeed } from './data'
import { createFrontHandlers } from './handlers'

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
    persistenceKey: 'vibe-coding-wiki:pet-toy-store:front:v1',
  })
  const bridge = installPreviewResetBridge({
    runtime,
    projectSlug: 'pet-toy-store',
    side: 'front',
    target: targetWindow,
    clearSession() {
      useAuthStore(pinia).clear()
      clearAuthSession(targetWindow)
    },
    reloadOnReset: true,
  })
  return { runtime, bridge }
}
