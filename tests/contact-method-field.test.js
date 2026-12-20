import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import ContactMethodField from '../apps/portfolio/src/components/ContactMethodField.vue'

let wrapper

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

function mountField(props = {}) {
  wrapper = mount(ContactMethodField, {
    props: {
      method: '',
      value: '',
      methodError: '',
      valueError: '',
      idPrefix: 'test-contact',
      ...props,
    },
    attachTo: document.body,
  })
  return wrapper
}

describe('contact method field', () => {
  it('renders icon-plus-text choices, selected state, and dynamic input labels', async () => {
    const field = mountField()
    const trigger = field.find('[role="combobox"]')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(trigger.text()).toContain('选择微信 / QQ')

    await trigger.trigger('click')
    const options = field.findAll('[role="option"]')
    expect(options).toHaveLength(2)
    expect(options[0].text()).toBe('微信')
    expect(options[0].find('svg').exists()).toBe(true)
    expect(options[1].text()).toBe('QQ')
    expect(options[1].find('svg').exists()).toBe(true)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(trigger.attributes('aria-activedescendant')).toBe('test-contact-option-0')

    await field.setProps({ method: 'wechat' })
    expect(field.find('label[for="test-contact-value"]').text()).toBe('微信号')
    await field.setProps({ method: 'qq' })
    expect(field.find('label[for="test-contact-value"]').text()).toBe('QQ号')
  })

  it('supports arrow, Home, End, Enter, Space, Escape, Tab, and pointer selection', async () => {
    const field = mountField()
    const trigger = field.find('[role="combobox"]')

    await trigger.trigger('keydown', { key: 'ArrowDown' })
    expect(field.find('[role="listbox"]').isVisible()).toBe(true)
    expect(trigger.attributes('aria-activedescendant')).toContain('-option-0')
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    expect(trigger.attributes('aria-activedescendant')).toContain('-option-1')
    await trigger.trigger('keydown', { key: 'Enter' })
    expect(field.emitted('update:method').at(-1)).toEqual(['qq'])
    expect(field.find('[role="listbox"]').isVisible()).toBe(false)

    await trigger.trigger('keydown', { key: 'ArrowUp' })
    expect(trigger.attributes('aria-activedescendant')).toContain('-option-1')
    await trigger.trigger('keydown', { key: 'Home' })
    expect(trigger.attributes('aria-activedescendant')).toContain('-option-0')
    await trigger.trigger('keydown', { key: 'End' })
    expect(trigger.attributes('aria-activedescendant')).toContain('-option-1')
    await trigger.trigger('keydown', { key: ' ' })
    expect(field.emitted('update:method').at(-1)).toEqual(['qq'])

    await trigger.trigger('click')
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    trigger.element.dispatchEvent(escape)
    await nextTick()
    expect(escape.defaultPrevented).toBe(true)
    expect(field.find('[role="listbox"]').isVisible()).toBe(false)

    await trigger.trigger('click')
    const tab = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    })
    trigger.element.dispatchEvent(tab)
    await nextTick()
    expect(tab.defaultPrevented).toBe(false)
    expect(field.find('[role="listbox"]').isVisible()).toBe(false)

    await trigger.trigger('click')
    await field.findAll('[role="option"]')[1].trigger('click')
    expect(field.emitted('update:method').at(-1)).toEqual(['qq'])
  })

  it('closes on an outside pointer press and wires contact errors to the group', async () => {
    const field = mountField({
      methodError: '请选择微信或 QQ',
      valueError: '请填写对应的联系方式账号',
    })
    const trigger = field.find('[role="combobox"]')
    await trigger.trigger('click')
    expect(field.find('[role="listbox"]').isVisible()).toBe(true)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(field.find('[role="listbox"]').isVisible()).toBe(false)
    expect(trigger.attributes('aria-invalid')).toBe('true')
    expect(trigger.attributes('aria-describedby')).toBe('test-contact-method-error')
    expect(field.find('input').attributes('aria-describedby')).toBe('test-contact-value-error')
    expect(field.find('.contact-field').attributes('aria-describedby')).toBe(
      'test-contact-method-error test-contact-value-error',
    )
    expect(field.findAll('.field-error').map((error) => error.text())).toEqual([
      '请选择微信或 QQ',
      '请填写对应的联系方式账号',
    ])
  })
})
