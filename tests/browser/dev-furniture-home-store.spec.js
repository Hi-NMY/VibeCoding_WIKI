import { expect, test } from '@playwright/test'

import {
  FURNITURE_VIEWPORTS,
  assertNoFurniturePreviewProblems,
  collectFurniturePreviewProblems,
  openFurniturePreview,
  runFurnitureAdminJourney,
  runFurnitureAdminReset,
  runFurnitureFrontJourney,
  runFurnitureFrontReset,
  waitForFurnitureFrame,
} from './furniture-home-store-preview-helpers.js'

const origin = `http://127.0.0.1:${process.env.PET_TOY_DEV_PORT}`

for (const viewport of FURNITURE_VIEWPORTS) {
  test(`furniture front journey works through the development preview at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } })
    const page = await context.newPage()
    const problems = collectFurniturePreviewProblems(page, context)
    const demoRequests = []
    page.on('request', (request) => {
      if (request.url().includes('/demos/furniture-home-store/')) demoRequests.push(request.url())
    })

    await page.goto('/projects/furniture-home-store')
    await expect(page.getByRole('heading', { name: '栖居家居｜家具商城独立网站' })).toBeVisible()
    await expect(page.getByRole('link', { name: '打开用户端' })).toBeVisible()
    expect(demoRequests).toEqual([])
    await page.getByRole('link', { name: '打开用户端' }).click()
    const frame = await waitForFurnitureFrame(page)
    expect(demoRequests.length).toBeGreaterThan(0)
    await runFurnitureFrontJourney(page, frame, viewport)
    assertNoFurniturePreviewProblems(problems, origin)
    await context.close()
  })

  test(`furniture admin journey mutates key operations in development at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } })
    const page = await context.newPage()
    const problems = collectFurniturePreviewProblems(page, context)
    await page.goto('/projects/furniture-home-store')
    await page.getByRole('link', { name: '打开管理端' }).click()
    const frame = await waitForFurnitureFrame(page)
    await runFurnitureAdminJourney(page, frame, viewport)
    assertNoFurniturePreviewProblems(problems, origin)
    await context.close()
  })

  test(`furniture front reset clears only scoped state in development at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } })
    const page = await context.newPage()
    const problems = collectFurniturePreviewProblems(page, context)
    const frame = await openFurniturePreview(page, 'front')
    await runFurnitureFrontReset(page, frame)
    assertNoFurniturePreviewProblems(problems, origin)
    await context.close()
  })

  test(`furniture admin reset restores seeded stock in development at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } })
    const page = await context.newPage()
    const problems = collectFurniturePreviewProblems(page, context)
    const frame = await openFurniturePreview(page, 'admin')
    await runFurnitureAdminReset(page, frame)
    assertNoFurniturePreviewProblems(problems, origin)
    await context.close()
  })
}
