import {
  installMockRuntime,
  installPreviewResetBridge,
} from '@vibe-coding-wiki/mock-runtime'

import pinia from '@/store'
import { useAdminAuthStore } from '@/store/modules/auth'
import { clearAdminSession } from '@/utils/auth'
import { createDemoSeed } from './data'
import { createAdminHandlers } from './handlers'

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
    persistenceKey: 'vibe-coding-wiki:pet-toy-store:admin:v1',
  })
  const bridge = installPreviewResetBridge({
    runtime,
    projectSlug: 'pet-toy-store',
    side: 'admin',
    target: targetWindow,
    clearSession() {
      useAdminAuthStore(pinia).clear()
      clearAdminSession(targetWindow)
    },
    reloadOnReset: true,
  })
  return { runtime, bridge }
}
