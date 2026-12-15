import { createApp, h } from 'vue'
import { RouterView, createMemoryHistory, createRouter } from 'vue-router'

import DemoPreview from '@/components/DemoPreview.vue'
import '@/style.css'

const fixtureProject = {
  slug: 'preview-fixture',
  title: '预览宿主测试',
  summary: '仅用于浏览器交互测试。',
  businessTypes: ['测试'],
  frameworks: ['Vue 3'],
  updatedAt: '2026-12-14',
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
  mockNotice: '测试夹具使用前端 mock 数据。',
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
createApp({ render: () => h(RouterView) }).use(router).mount('#app')
