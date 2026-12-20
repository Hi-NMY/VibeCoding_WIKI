import { expect, test } from '@playwright/test'

const simulationNotice = '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求'
const demandLabel = '若没有你中意的项目，请点击 说出需求'
const consultationLabel = '对项目有疑问？想咨询？，请点击联系我'
const formViewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

test('wires catalog actions to their matching forms and keeps the dock catalog-only', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/projects', { waitUntil: 'networkidle' })

  const demand = page.getByRole('button', { name: demandLabel })
  await demand.click()
  const dialog = page.locator('dialog.inquiry-dialog')
  const panel = dialog.locator('.inquiry-panel')
  await expect(dialog).toBeVisible()
  await expect(panel).toHaveAttribute('data-inquiry-kind', 'demand')
  await expect(page.locator('#inquiry-title')).toBeVisible()
  await expect(page.locator('#inquiry-content')).toBeVisible()
  await expect(page.locator('#inquiry-extra')).toBeVisible()
  await expect(page.locator('#inquiry-dialog-title')).toBeFocused()
  await page.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  await expect(demand).toBeFocused()

  const consultation = page.getByRole('button', { name: consultationLabel })
  await consultation.click()
  await expect(panel).toHaveAttribute('data-inquiry-kind', 'consultation')
  await expect(page.locator('#inquiry-question')).toBeVisible()
  await expect(page.locator('#inquiry-title')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(consultation).toBeFocused()

  for (const path of [
    '/projects/pet-toy-store',
    '/preview/pet-toy-store/front',
    '/projects/not-a-project',
  ]) {
    await page.goto(path, { waitUntil: 'networkidle' })
    await expect(page.locator('.rail-bottom')).toHaveCount(0)
    await expect(page.locator('dialog.inquiry-dialog')).toHaveCount(0)
  }
})

test('operates the contact method dropdown by keyboard and validates the pair', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: demandLabel }).click()
  const dialog = page.locator('dialog.inquiry-dialog')
  const trigger = dialog.getByRole('combobox')
  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  const listbox = dialog.getByRole('listbox')
  await expect(listbox).toBeVisible()
  const options = listbox.getByRole('option')
  await expect(options).toHaveText(['微信', 'QQ'])
  await expect(options.nth(0).locator('svg')).toHaveCount(1)
  await expect(options.nth(1).locator('svg')).toHaveCount(1)
  await expect(trigger).toHaveAttribute('aria-activedescendant', /option-0/)

  await page.keyboard.press('End')
  await expect(trigger).toHaveAttribute('aria-activedescendant', /option-1/)
  await page.keyboard.press('Home')
  await expect(trigger).toHaveAttribute('aria-activedescendant', /option-0/)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(listbox).toBeHidden()
  await expect(trigger).toContainText('QQ')
  await expect(page.locator('label[for="inquiry-contact-value"]')).toHaveText('QQ号')

  await trigger.focus()
  await page.keyboard.press('ArrowUp')
  await expect(listbox).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(listbox).toBeHidden()
  await expect(page.locator('#inquiry-contact-value')).toBeFocused()

  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  await expect(listbox).toBeHidden()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.getByRole('button', { name: demandLabel }).click()
  await page.locator('#inquiry-title').fill('测试项目')
  await page.locator('#inquiry-content').fill('测试需求')
  await dialog.getByRole('combobox').click()
  await dialog.getByRole('option', { name: '微信' }).click()
  await page.getByRole('button', { name: '提交需求' }).click()
  await expect(page.locator('#inquiry-contact-value')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#inquiry-contact-value')).toBeFocused()
  await expect(page.locator('#inquiry-contact-value-error')).toHaveText('请填写对应的联系方式账号')
})

test('validates both forms and shows only the honest static result', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  const dialog = page.locator('dialog.inquiry-dialog')

  await page.getByRole('button', { name: demandLabel }).click()
  await page.getByRole('button', { name: '提交需求' }).click()
  await expect(page.locator('#inquiry-title')).toBeFocused()
  await expect(page.locator('#inquiry-title-error')).toHaveText('请填写题目名')
  await expect(page.locator('#inquiry-content-error')).toHaveText('请填写需求内容')
  await expect(page.locator('#inquiry-contact-method')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#inquiry-contact-value')).toHaveAttribute('aria-invalid', 'true')

  await page.locator('#inquiry-title').fill('作品集新项目')
  await page.locator('#inquiry-content').fill('希望做一个新的作品集展示项目')
  await page.locator('#inquiry-extra').fill('优先适配桌面与移动端')
  await page.locator('#inquiry-contact-method').click()
  await dialog.getByRole('option', { name: '微信' }).click()
  await page.locator('#inquiry-contact-value').fill('niuniubumadaima')
  await page.getByRole('button', { name: '提交需求' }).click()
  await expect(dialog.locator('.inquiry-result')).toHaveText('当前为静态展示，内容未发送')
  await expect(dialog).not.toContainText(/已发送|已保存|提交成功|已联系到作者/)
  await page.getByRole('button', { name: '关闭', exact: true }).click()
  await expect(dialog).toBeHidden()

  await page.getByRole('button', { name: consultationLabel }).click()
  await expect(page.locator('#inquiry-title')).toHaveCount(0)
  await page.locator('#inquiry-question').fill('这个项目有真实后台吗？')
  await page.locator('#inquiry-contact-method').click()
  await dialog.getByRole('option', { name: 'QQ' }).click()
  await expect(page.locator('label[for="inquiry-contact-value"]')).toHaveText('QQ号')
  await page.locator('#inquiry-contact-value').fill('12345678')
  await page.getByRole('button', { name: '提交问题' }).click()
  await expect(dialog.locator('.inquiry-result')).toHaveText('当前为静态展示，内容未发送')
  await page.getByRole('button', { name: '关闭', exact: true }).click()
})

for (const viewport of formViewports) {
  test(`completes modal dismissal, focus return, and route cleanup at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await page.goto('/projects', { waitUntil: 'networkidle' })
    const dialog = page.locator('dialog.inquiry-dialog')
    const demand = page.getByRole('button', { name: demandLabel })

    await demand.click()
    await expect(dialog).toBeVisible()
    const panel = dialog.locator('.inquiry-panel')
    const panelBox = await panel.boundingBox()
    const scrimPoint =
      viewport.width <= 620
        ? { x: 6, y: 10 }
        : { x: Math.max(4, panelBox.x - 12), y: Math.max(4, panelBox.y - 12) }
    await page.mouse.click(scrimPoint.x, scrimPoint.y)
    await expect(dialog).toBeHidden()
    await expect(demand).toBeFocused()
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('')

    await demand.click()
    await dialog.locator('.inquiry-close').click()
    await expect(dialog).toBeHidden()
    await demand.click()
    await expect(dialog).toBeVisible()
    await expect(page.locator('#inquiry-dialog-title')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    const card = page.locator('.project-sample[data-project-slug="pet-toy-store"]')
    await card.scrollIntoViewIfNeeded()
    await card.locator('.project-card-link').click()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    await page.locator('.back-link').click()
    await expect(page).toHaveURL('/projects')

    const historyLength = await page.evaluate(() => history.length)
    await demand.click()
    await expect(dialog).toBeVisible()
    expect(await page.evaluate(() => history.length)).toBe(historyLength)
    await page.goForward()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    await expect(dialog).toHaveCount(0)
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
    await context.close()
  })
}

for (const viewport of formViewports) {
  test(`keeps both form layouts operable with errors at ${viewport.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await page.goto('/projects', { waitUntil: 'networkidle' })
    const dialog = page.locator('dialog.inquiry-dialog')
    const demand = page.getByRole('button', { name: demandLabel })
    await demand.click()
    await page.getByRole('button', { name: '提交需求' }).click()
    await page.locator('#inquiry-contact-value-error').scrollIntoViewIfNeeded()

    const demandLayout = await page.evaluate(() => {
      const read = (selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        return {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        }
      }
      return {
        panel: read('.inquiry-panel'),
        body: read('.inquiry-body'),
        footer: read('.inquiry-footer'),
        lastError: read('#inquiry-contact-value-error'),
        buttons: [...document.querySelectorAll('.inquiry-footer button')].map((button) => {
          const rect = button.getBoundingClientRect()
          return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right }
        }),
      }
    })
    expect(demandLayout.footer.top).toBeGreaterThanOrEqual(demandLayout.body.bottom - 1)
    expect(demandLayout.lastError.bottom).toBeLessThanOrEqual(demandLayout.body.bottom)
    expect(
      demandLayout.buttons.every((button) => button.top >= 0 && button.bottom <= viewport.height),
    ).toBe(true)
    if (viewport.width <= 620) {
      expect(demandLayout.panel.left).toBeCloseTo(0, 0)
      expect(demandLayout.panel.right).toBeCloseTo(viewport.width, 0)
      expect(demandLayout.panel.top).toBeGreaterThanOrEqual(48)
      expect(demandLayout.panel.bottom).toBeCloseTo(viewport.height, 0)
    } else {
      expect(demandLayout.panel.left).toBeGreaterThan(0)
      expect(demandLayout.panel.right).toBeLessThan(viewport.width)
      expect(demandLayout.panel.top).toBeGreaterThan(0)
      expect(demandLayout.panel.bottom).toBeLessThan(viewport.height)
    }

    await page.locator('#inquiry-title').focus()
    for (let index = 0; index < 9; index += 1) {
      await page.keyboard.press('Tab')
      expect(
        await page.evaluate(() =>
          Boolean(document.activeElement?.closest('dialog.inquiry-dialog')),
        ),
      ).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await page.getByRole('button', { name: consultationLabel }).click()
    await page.getByRole('button', { name: '提交问题' }).click()
    await page.locator('#inquiry-question-error').scrollIntoViewIfNeeded()
    await expect(page.locator('#inquiry-question-error')).toBeVisible()
    await expect(page.getByRole('button', { name: '提交问题' })).toBeVisible()
    await expect(page.getByRole('button', { name: '取消' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await demand.click()
    const reduced = await dialog.locator('.inquiry-panel').evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        transform: style.transform,
        transitionProperty: style.transitionProperty,
      }
    })
    const reducedEntry = await demand.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        transform: style.transform,
        transitionProperty: style.transitionProperty,
      }
    })
    expect(reduced.transform).toBe('none')
    expect(reduced.transitionProperty).not.toContain('transform')
    expect(reducedEntry.transform).toBe('none')
    expect(reducedEntry.transitionProperty).not.toContain('transform')
    await page.keyboard.press('Escape')
    await context.close()
  })
}

for (const viewport of formViewports) {
  test(`performs no network, navigation, or storage activity from forms at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const requests = []
    const sockets = []
    page.on('request', (request) => requests.push(request.url()))
    page.on('websocket', (socket) => sockets.push(socket.url()))
    await page.goto('/projects', { waitUntil: 'networkidle' })
    await page.waitForTimeout(150)
    requests.length = 0
    sockets.length = 0
    await page.evaluate(() => {
      window.__inquiryMarker = 'same-document'
      window.__inquiryWrites = []
      const prototype = window.Storage.prototype
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = prototype[method]
        prototype[method] = function (...args) {
          window.__inquiryWrites.push([method, ...args])
          return original.apply(this, args)
        }
      }
    })
    const initialUrl = page.url()
    const dialog = page.locator('dialog.inquiry-dialog')

    await page.getByRole('button', { name: demandLabel }).click()
    await page.getByRole('button', { name: '提交需求' }).click()
    await page.locator('#inquiry-title').fill('静态测试题目')
    await page.locator('#inquiry-content').fill('静态测试需求内容')
    await page.locator('#inquiry-contact-method').click()
    await dialog.getByRole('option', { name: '微信' }).click()
    await page.locator('#inquiry-contact-value').fill('niuniubumadaima')
    await page.getByRole('button', { name: '提交需求' }).click()
    await expect(dialog.locator('.inquiry-result')).toHaveText('当前为静态展示，内容未发送')
    await page.getByRole('button', { name: '关闭', exact: true }).click()

    await page.getByRole('button', { name: consultationLabel }).click()
    await page.locator('#inquiry-question').fill('静态测试问题')
    await page.locator('#inquiry-contact-method').click()
    await dialog.getByRole('option', { name: 'QQ' }).click()
    await page.locator('#inquiry-contact-value').fill('12345678')
    await page.getByRole('button', { name: '提交问题' }).click()
    await expect(dialog.locator('.inquiry-result')).toHaveText('当前为静态展示，内容未发送')
    await page.getByRole('button', { name: '关闭', exact: true }).click()

    expect(requests).toEqual([])
    expect(sockets).toEqual([])
    expect(await page.evaluate(() => window.__inquiryWrites)).toEqual([])
    expect(page.url()).toBe(initialUrl)
    expect(await page.evaluate(() => window.__inquiryMarker)).toBe('same-document')
    expect(await page.evaluate(() => history.state?.portfolioEntry?.catalog?.search)).toBe('')
    await page.getByRole('button', { name: demandLabel }).click()
    expect(await page.locator('#inquiry-title').inputValue()).toBe('')
    expect(await page.locator('#inquiry-contact-value').inputValue()).toBe('')
    await page.keyboard.press('Escape')
    await context.close()
  })
}

test('keeps the catalog inquiry dock visible inside the desktop rail', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/projects', { waitUntil: 'networkidle' })

  const rail = page.locator('.control-rail')
  const dock = rail.locator('.rail-bottom')
  const demand = dock.getByRole('button', { name: demandLabel })
  const consultation = dock.getByRole('button', { name: consultationLabel })
  await expect(dock.getByText(simulationNotice, { exact: true })).toBeVisible()
  await expect(demand).toBeVisible()
  await expect(consultation).toBeVisible()

  const layout = await page.evaluate(() => {
    const read = (selector) => {
      const rect = document.querySelector(selector).getBoundingClientRect()
      return {
        x: rect.x,
        y: rect.y,
        right: rect.right,
        bottom: rect.bottom,
        height: rect.height,
      }
    }
    return {
      rail: read('.control-rail'),
      dock: read('.rail-bottom'),
      buttons: [...document.querySelectorAll('.inquiry-entry')].map((element) => {
        const rect = element.getBoundingClientRect()
        return { height: rect.height, y: rect.y, bottom: rect.bottom }
      }),
    }
  })
  expect(layout.dock.x).toBeGreaterThanOrEqual(layout.rail.x)
  expect(layout.dock.right).toBeLessThanOrEqual(layout.rail.right)
  expect(layout.dock.bottom).toBeLessThanOrEqual(1440)
  expect(layout.buttons.every((button) => button.height >= 44)).toBe(true)
  expect(layout.buttons[0].bottom).toBeLessThanOrEqual(layout.buttons[1].y)
})

test('keeps the mobile inquiry dock readable, touchable, and clear of catalog content', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await expect(page.locator('.catalog-shell')).toBeVisible()

  const dock = page.locator('.control-rail > .rail-bottom')
  const demand = dock.getByRole('button', { name: demandLabel })
  const consultation = dock.getByRole('button', { name: consultationLabel })
  await expect(dock.getByText(simulationNotice, { exact: true })).toBeVisible()
  await expect(demand).toBeVisible()
  await expect(consultation).toBeVisible()
  await expect(page.locator('.rail-content')).toBeHidden()

  await demand.focus()
  const focusStyle = await demand.evaluate((element) => {
    const style = getComputedStyle(element)
    return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth }
  })
  expect(focusStyle.outlineStyle).toBe('solid')
  expect(Number.parseFloat(focusStyle.outlineWidth)).toBeGreaterThanOrEqual(2)

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const layout = await page.evaluate(() => {
    const dockElement = document.querySelector('.rail-bottom')
    const dockRect = dockElement.getBoundingClientRect()
    const lastCard = [...document.querySelectorAll('.project-sample')].at(-1)
    const lastRect = lastCard.getBoundingClientRect()
    return {
      dock: {
        top: dockRect.top,
        bottom: dockRect.bottom,
        width: dockRect.width,
        paddingBottom: Number.parseFloat(getComputedStyle(dockElement).paddingBottom),
      },
      lastCardBottom: lastRect.bottom,
      buttons: [...document.querySelectorAll('.inquiry-entry')].map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          height: rect.height,
          left: rect.left,
          right: rect.right,
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
          scrollHeight: element.scrollHeight,
          clientHeight: element.clientHeight,
        }
      }),
      shellPaddingBottom: Number.parseFloat(
        getComputedStyle(document.querySelector('.catalog-shell')).paddingBottom,
      ),
    }
  })

  expect(layout.dock.bottom).toBeCloseTo(844, 0)
  expect(layout.dock.width).toBeCloseTo(390, 0)
  expect(layout.dock.paddingBottom).toBeGreaterThanOrEqual(10)
  expect(layout.shellPaddingBottom).toBeGreaterThanOrEqual(layout.dock.bottom - layout.dock.top + 8)
  expect(layout.lastCardBottom).toBeLessThanOrEqual(layout.dock.top)
  expect(layout.buttons.every((button) => button.height >= 44)).toBe(true)
  expect(layout.buttons.every((button) => button.left >= 0 && button.right <= 390)).toBe(true)
  expect(
    layout.buttons.every(
      (button) =>
        button.scrollWidth <= button.clientWidth + 1 &&
        button.scrollHeight <= button.clientHeight + 1,
    ),
  ).toBe(true)
})
