import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import PortfolioInquiryDialog from '../apps/portfolio/src/components/PortfolioInquiryDialog.vue'

let wrapper

beforeAll(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '')
    }
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  document.body.style.overflow = ''
  document.body.style.paddingRight = ''
})

async function mountDialog({ kind = 'demand', open = false } = {}) {
  const trigger = document.createElement('button')
  trigger.textContent = '打开表单'
  document.body.appendChild(trigger)
  trigger.focus()
  wrapper = mount(PortfolioInquiryDialog, {
    props: { kind, open },
    attachTo: document.body,
  })
  if (!open) {
    await wrapper.setProps({ open: true })
  }
  await nextTick()
  await nextTick()
  return { trigger, dialog: wrapper }
}

describe('portfolio inquiry dialog', () => {
  it('uses CSS motion and reduced-motion branches without timer-controlled visibility', () => {
    const dialogSource = readFileSync(
      resolve(process.cwd(), 'apps/portfolio/src/components/PortfolioInquiryDialog.vue'),
      'utf8',
    )
    const contactSource = readFileSync(
      resolve(process.cwd(), 'apps/portfolio/src/components/ContactMethodField.vue'),
      'utf8',
    )
    const styles = readFileSync(resolve(process.cwd(), 'apps/portfolio/src/style.css'), 'utf8')
    expect(dialogSource).not.toMatch(/setTimeout|setInterval/)
    expect(contactSource).not.toMatch(/setTimeout|setInterval/)
    expect(styles).toMatch(/@starting-style\s*\{\s*\.inquiry-dialog\[open\]/)
    expect(styles).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.inquiry-dialog\s*\{\s*--inquiry-panel-enter-transform:\s*none/s,
    )
  })

  it('opens the demand form as a modal, focuses the title, and traps Tab', async () => {
    const { dialog } = await mountDialog()
    const modal = dialog.find('dialog.inquiry-dialog')
    const panel = dialog.find('.inquiry-panel')

    expect(modal.attributes('open')).toBeDefined()
    expect(modal.attributes('aria-labelledby')).toBe('inquiry-dialog-title')
    expect(document.activeElement).toBe(dialog.find('#inquiry-dialog-title').element)
    expect(document.body.style.overflow).toBe('hidden')
    expect(dialog.find('label[for="inquiry-title"]').text()).toContain('题目名')
    expect(dialog.find('label[for="inquiry-content"]').text()).toContain('需求内容')
    expect(dialog.find('label[for="inquiry-extra"]').text()).toContain('额外要求')
    expect(dialog.find('.contact-field legend').text()).toContain('联系方式')

    const close = dialog.find('.inquiry-close').element
    const submit = dialog.find('button[type="submit"]').element
    submit.focus()
    await panel.trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    close.focus()
    await panel.trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(submit)
  })

  it('shows field-associated errors and focuses the first invalid demand control', async () => {
    const { dialog } = await mountDialog()

    await dialog.find('form').trigger('submit')
    await flushPromises()

    expect(dialog.find('#inquiry-title').attributes('aria-invalid')).toBe('true')
    expect(dialog.find('#inquiry-content').attributes('aria-invalid')).toBe('true')
    expect(dialog.find('[role="combobox"]').attributes('aria-invalid')).toBe('true')
    expect(dialog.find('#inquiry-contact-value').attributes('aria-invalid')).toBe('true')
    expect(dialog.find('#inquiry-title-error').text()).toBe('请填写题目名')
    expect(document.activeElement).toBe(dialog.find('#inquiry-title').element)
    expect(dialog.find('.inquiry-result').exists()).toBe(false)
  })

  it('submits only to the exact static notice and resets after closing and reopening', async () => {
    const { dialog, trigger } = await mountDialog()
    await dialog.find('#inquiry-title').setValue('想做一个新商城')
    await dialog.find('#inquiry-content').setValue('需要商品、订单和模拟支付能力')
    await dialog.find('[role="combobox"]').trigger('click')
    await dialog.findAll('[role="option"]')[0].trigger('click')
    await dialog.find('#inquiry-contact-value').setValue('niuniubumadaima')
    await dialog.find('form').trigger('submit')
    await flushPromises()

    expect(dialog.find('.inquiry-result').text()).toBe('当前为静态展示，内容未发送')
    expect(dialog.text()).not.toMatch(/已发送|已保存|已联系到作者|提交成功/)
    expect(dialog.find('form').exists()).toBe(false)

    await dialog.find('.inquiry-footer .secondary-button').trigger('click')
    expect(dialog.emitted('close')).toHaveLength(1)
    await dialog.setProps({ open: false })
    await nextTick()
    await nextTick()
    expect(dialog.find('dialog').attributes('open')).toBeUndefined()
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(trigger)

    await dialog.setProps({ open: true })
    await nextTick()
    await nextTick()
    expect(dialog.find('#inquiry-title').element.value).toBe('')
    expect(dialog.find('.inquiry-result').exists()).toBe(false)
  })

  it('renders the consultation form and accepts a valid question without demand fields', async () => {
    const { dialog } = await mountDialog({ kind: 'consultation' })
    expect(dialog.find('#inquiry-question').exists()).toBe(true)
    expect(dialog.find('#inquiry-title').exists()).toBe(false)
    expect(dialog.find('#inquiry-content').exists()).toBe(false)

    await dialog.find('#inquiry-question').setValue('这个项目使用真实后台吗？')
    await dialog.find('[role="combobox"]').trigger('keydown', { key: 'ArrowDown' })
    await dialog.find('[role="combobox"]').trigger('keydown', { key: 'Enter' })
    expect(dialog.find('label[for="inquiry-contact-value"]').text()).toBe('微信号')
    await dialog.find('#inquiry-contact-value').setValue('niuniubumadaia')
    await dialog.find('form').trigger('submit')
    await flushPromises()

    expect(dialog.find('.inquiry-result').text()).toBe('当前为静态展示，内容未发送')
    expect(document.activeElement).toBe(dialog.find('.inquiry-result').element)
  })

  it('closes once through Escape, cancel, or scrim and cleans up on unmount', async () => {
    const first = await mountDialog()
    await first.dialog.find('dialog').trigger('keydown', { key: 'Escape' })
    expect(first.dialog.emitted('close')).toHaveLength(1)
    await first.dialog.find('.inquiry-scrim').trigger('click')
    expect(first.dialog.emitted('close')).toHaveLength(1)
    first.dialog.unmount()
    wrapper = undefined
    expect(document.body.style.overflow).toBe('')

    const second = await mountDialog()
    await second.dialog.find('.inquiry-footer .secondary-button').trigger('click')
    expect(second.dialog.emitted('close')).toHaveLength(1)
    second.dialog.unmount()
    wrapper = undefined
    expect(document.body.style.overflow).toBe('')
    expect(document.querySelector('dialog.inquiry-dialog')).toBeNull()
  })
})
