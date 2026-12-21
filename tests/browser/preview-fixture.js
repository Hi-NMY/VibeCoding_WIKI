import { createApp, h } from 'vue'
import { RouterView, createMemoryHistory, createRouter } from 'vue-router'

import DemoPreview from '@/components/DemoPreview.vue'
import '@/style.css'

const fixtureProject = {
  slug: 'preview-fixture',
  title: '预览宿主测试',
  summary: '仅用于浏览器交互测试。',
  cardSummary: '预览夹具',
  businessCategoryIds: ['commerce'],
  businessSubcategoryId: 'pet-retail',
  presence: { front: true, admin: true, miniProgram: false },
  frameworks: ['Vue 3'],
  features: ['测试预览'],
  updatedAt: '2026-12-14',
  previews: {
    front: {
      available: true,
      entryPath: '/preview-fixture-demo.html?side=front',
      resetSupported: true,
    },
    admin: {
      available: true,
      entryPath: '/preview-fixture-demo.html?side=admin&reportError=1',
      resetSupported: true,
    },
  },
  screenshot: '/assets/images/projects/pet-toy-store.png',
  screenshotAlt: '预览夹具',
  theme: { accent: '#2c5dff', surface: '#ffffff', ink: '#171a1f' },
}

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    {
      path: '/',
      component: {
        render: () =>
          h(DemoPreview, {
            project: fixtureProject,
            initialSide: 'front',
            autoStart: false,
          }),
      },
    },
    {
      path: '/projects',
      component: {
        render: () => h('h1', 'Fixture project catalog'),
      },
    },
    {
      path: '/projects/:slug',
      component: {
        render: () => h('h1', 'Fixture project detail reached'),
      },
    },
  ],
})

await router.push('/')
await router.isReady()
createApp({ render: () => h(RouterView) })
  .use(router)
  .mount('#app')
