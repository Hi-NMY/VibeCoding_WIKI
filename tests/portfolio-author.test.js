import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import AuthorProfilePanel from '../apps/portfolio/src/components/AuthorProfilePanel.vue'
import {
  AUTHOR_PENDING_LABEL,
  getAuthorAvatarAlt,
  getAuthorContactRows,
  getAuthorDisplayName,
  getAuthorFieldRows,
  portfolioAuthor,
} from '../apps/portfolio/src/data/author.js'
import portfolioAuthorManifest from '../apps/portfolio/src/data/portfolioAuthor.json'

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
})

describe('portfolio author data', () => {
  it('keeps runtime author data aligned with the shared injected manifest', () => {
    expect(portfolioAuthor).toEqual(portfolioAuthorManifest)
    expect(portfolioAuthor.avatar).toBe('/assets/images/author/hi-nmy-github-avatar.png')
  })

  it('contains the verified avatar, confirmed public contacts, and explicit pending fields', () => {
    expect(portfolioAuthor.account).toBe('Hi-NMY')
    expect(portfolioAuthor.githubUrl).toBeUndefined()
    expect(portfolioAuthor.avatar).toContain('hi-nmy-github-avatar')
    expect(portfolioAuthor.role).toBe('项目作者 / 独立开发')
    expect(portfolioAuthor.focusAreas).toBeUndefined()
    expect(getAuthorDisplayName()).toBe('Hi-NMY')
    expect(getAuthorAvatarAlt()).toBe('Hi-NMY 的头像')
    expect(getAuthorContactRows()).toEqual([
      { type: 'wechat', label: '微信', value: 'niuniubumadaima' },
      { type: 'xiaohongshu', label: '小红书', value: '牛牛VibeCoding' },
    ])

    const fields = getAuthorFieldRows()
    expect(fields).toHaveLength(3)
    expect(fields.every((field) => field.pending)).toBe(true)
    expect(fields.every((field) => field.value === AUTHOR_PENDING_LABEL)).toBe(true)
  })

  it('uses configured optional values and keeps omitted fields visibly pending', () => {
    const configuredAuthor = {
      ...portfolioAuthor,
      displayName: '配置名称',
      introduction: '一段已经确认的简介',
      location: '',
    }
    expect(getAuthorDisplayName(configuredAuthor)).toBe('配置名称')

    const values = Object.fromEntries(
      getAuthorFieldRows(configuredAuthor).map((field) => [field.key, field]),
    )
    expect(values.displayName).toMatchObject({ value: '配置名称', pending: false })
    expect(values.introduction).toMatchObject({
      value: '一段已经确认的简介',
      pending: false,
    })
    expect(values.location).toMatchObject({
      value: AUTHOR_PENDING_LABEL,
      pending: true,
    })
    expect(values.contact).toBeUndefined()
  })
})

describe('author profile panel', () => {
  it('uses modal state and CSS instead of fixed close timers', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'apps/portfolio/src/components/AuthorProfilePanel.vue'),
      'utf8',
    )
    expect(source).not.toMatch(/setTimeout|setInterval/)
    expect(source).toContain('showModal')
    expect(source).toContain('currentDialog.close')
    expect(source).toContain('--author-dialog-left')
    expect(source).toContain('--author-dialog-top')
    expect(source).toContain('author-scrim')
  })

  it('exposes confirmed contacts without GitHub, focus areas, or invented facts', async () => {
    wrapper = mount(AuthorProfilePanel, {
      props: { open: false, author: portfolioAuthor },
      attachTo: document.body,
    })
    const trigger = document.createElement('button')
    trigger.textContent = '打开作者资料'
    document.body.appendChild(trigger)
    const rail = document.createElement('div')
    rail.className = 'control-rail'
    rail.getBoundingClientRect = () => ({ right: 320, bottom: 1440 })
    document.body.prepend(rail)
    trigger.focus()

    await wrapper.setProps({ open: true })
    await nextTick()
    await nextTick()

    const dialog = wrapper.find('dialog.author-dialog')
    expect(dialog.attributes('open')).toBeDefined()
    expect(dialog.attributes('aria-labelledby')).toBe('author-panel-title')
    expect(dialog.element.style.getPropertyValue('--author-dialog-left')).toBe('320px')
    expect(wrapper.find('.author-scrim').attributes('tabindex')).toBe('-1')
    expect(wrapper.find('.author-scrim').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.author-avatar').attributes('alt')).toBe('Hi-NMY 的头像')
    expect(wrapper.findAll('.author-contact-row')).toHaveLength(2)
    expect(wrapper.find('[data-contact-type="wechat"]').text()).toContain('微信')
    expect(wrapper.find('[data-contact-type="wechat"]').text()).toContain('niuniubumadaima')
    expect(wrapper.find('[data-contact-type="xiaohongshu"]').text()).toContain('小红书')
    expect(wrapper.find('[data-contact-type="xiaohongshu"]').text()).toContain('牛牛VibeCoding')
    expect(wrapper.text().toLowerCase()).not.toContain('github')
    expect(wrapper.find('a.author-github-link').exists()).toBe(false)
    expect(wrapper.text()).toContain('项目作者 / 独立开发')
    expect(wrapper.text()).not.toContain('关注方向')
    expect(wrapper.text()).not.toContain('多商家电商')
    expect(wrapper.find('.author-focus-list').exists()).toBe(false)
    expect(wrapper.findAll('.author-fact-row dd.is-pending')).toHaveLength(3)
    expect(wrapper.text()).toContain('标签不是个人事实')
    expect(document.activeElement).toBe(wrapper.find('.author-panel-close').element)
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('traps focus, closes with Escape, and restores focus and page scrolling', async () => {
    wrapper = mount(AuthorProfilePanel, {
      props: { open: false, author: portfolioAuthor },
      attachTo: document.body,
    })
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    await wrapper.setProps({ open: true })
    await nextTick()

    const closeButton = wrapper.find('.author-panel-close').element
    const panel = wrapper.find('.author-panel')

    closeButton.focus()
    await panel.trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(closeButton)

    closeButton.focus()
    await panel.trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(closeButton)

    await panel.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('close')).toHaveLength(1)

    await wrapper.setProps({ open: false })
    await nextTick()
    await nextTick()
    expect(wrapper.find('.author-dialog').attributes('open')).toBeUndefined()
    expect(document.activeElement).toBe(trigger)
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingRight).toBe('')
  })

  it('accepts cancel and backdrop close, then reopens immediately without a timer', async () => {
    wrapper = mount(AuthorProfilePanel, {
      props: { open: false, author: portfolioAuthor },
      attachTo: document.body,
    })
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    await wrapper.setProps({ open: true })
    await nextTick()
    await nextTick()
    await wrapper.find('.author-panel').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('close')).toHaveLength(1)

    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })
    await nextTick()
    await nextTick()
    expect(wrapper.find('.author-dialog').attributes('open')).toBeDefined()
    expect(document.activeElement).toBe(wrapper.find('.author-panel-close').element)

    await wrapper.find('.author-scrim').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
    await wrapper.setProps({ open: false })
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(trigger)
    expect(document.body.style.overflow).toBe('')
  })
})
