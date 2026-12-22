import { expect, test } from '@playwright/test'

import {
  MENS_VIEWPORTS,
  assertMensPortfolioDetail,
  assertNoMensPreviewProblems,
  collectMensPreviewProblems,
  openMensPreview,
  openMensSideFromDetail,
  runMensAdminJourney,
  runMensAdminReset,
  runMensFrontApp,
  runMensFrontReset,
} from './mens-formalwear-preview-helpers.js'

const origin = 'http://127.0.0.1:4311'

for (const viewport of MENS_VIEWPORTS) {
  test(`mens formalwear front journey works from collected static output at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectMensPreviewProblems(page, context)
    await assertMensPortfolioDetail(page)
    const frame = await openMensSideFromDetail(page, 'front')
    await runMensFrontApp(page, frame, viewport)
    assertNoMensPreviewProblems(problems, origin)
    await context.close()
  })

  test(`mens formalwear admin journey mutates key operations in static output at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectMensPreviewProblems(page, context)
    await assertMensPortfolioDetail(page)
    const frame = await openMensSideFromDetail(page, 'admin')
    await runMensAdminJourney(page, frame, viewport)
    assertNoMensPreviewProblems(problems, origin)
    await context.close()
  })

  test(`mens formalwear front reset clears scoped state in static output at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectMensPreviewProblems(page, context)
    const frame = await openMensPreview(page, 'front')
    await runMensFrontReset(page, frame)
    assertNoMensPreviewProblems(problems, origin)
    await context.close()
  })

  test(`mens formalwear admin reset restores seeded stock in static output at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectMensPreviewProblems(page, context)
    const frame = await openMensPreview(page, 'admin')
    await runMensAdminReset(page, frame)
    assertNoMensPreviewProblems(problems, origin)
    await context.close()
  })
}
