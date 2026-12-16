import { expect, test } from '@playwright/test'

test('preview host keeps context across control and keyboard fullscreen exits', async ({
  page,
}) => {
  const consoleErrors = []
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text())
    }
  })

  await page.goto('http://127.0.0.1:4199/')
  await page.getByRole('button', { name: '加载演示' }).click()
  const frame = page.locator('iframe')
  await expect(frame).toBeVisible()
  const initialSource = await frame.getAttribute('src')
  expect(initialSource).toContain('/preview-fixture-demo.html')
  expect(initialSource).toContain('portfolioSide=front')

  const toolbar = page.locator('.preview-toolbar')
  const fullscreenControls = page.locator('.preview-fullscreen-controls')
  await page.getByRole('button', { name: '全屏预览' }).click()
  await expect(fullscreenControls.getByRole('button', { name: '退出全屏' })).toBeVisible()
  await fullscreenControls.getByRole('button', { name: '退出全屏' }).click()
  await expect(toolbar.getByRole('button', { name: '全屏预览' })).toBeVisible()

  await page.getByRole('button', { name: '全屏预览' }).click()
  await expect(fullscreenControls.getByRole('button', { name: '退出全屏' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(toolbar.getByRole('button', { name: '全屏预览' })).toBeVisible()

  await expect(frame).toHaveAttribute('src', initialSource)
  expect(consoleErrors).toEqual([])
})

test('versioned reset request is acknowledged and reflected in the host', async ({ page }) => {
  await page.goto('http://127.0.0.1:4199/')
  await page.getByRole('button', { name: '加载演示' }).click()
  await expect(page.locator('iframe')).toBeVisible()
  await expect(
    page.locator('.preview-toolbar').getByRole('button', { name: '重置数据' }),
  ).toBeEnabled()

  await page.locator('.preview-toolbar').getByRole('button', { name: '重置数据' }).click()
  await expect(page.getByRole('status').filter({ hasText: '演示数据已重置' })).toBeVisible()
})

test('runtime failure leaves side and project navigation usable', async ({ page }) => {
  await page.goto('http://127.0.0.1:4199/')
  await page.getByRole('button', { name: /管理端/ }).click()
  await page.getByRole('button', { name: '加载演示' }).click()

  await expect(page.getByText('演示运行失败')).toBeVisible()
  await expect(page.getByText('Fixture runtime failure')).toBeVisible()

  await page.getByRole('button', { name: /用户端/ }).click()
  await expect(page.locator('iframe')).toHaveAttribute('src', /portfolioSide=front/)

  await page.getByRole('link', { name: '返回项目案例' }).first().click()
  await expect(page.getByRole('heading', { name: 'Fixture project detail reached' })).toBeVisible()
})
