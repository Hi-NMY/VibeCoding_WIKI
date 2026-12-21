import { readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, resolve } from 'node:path'

import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import AuthorProfilePanel from '../apps/portfolio/src/components/AuthorProfilePanel.vue'
import * as authorData from '../apps/portfolio/src/data/author.js'
import {
  getAuthorAvatarAlt,
  getAuthorContactRows,
  getAuthorDisplayName,
  portfolioAuthor,
} from '../apps/portfolio/src/data/author.js'
import portfolioAuthorManifest from '../apps/portfolio/src/data/portfolioAuthor.json'

let wrapper

function productionTextFiles(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const path = resolve(directory, entry)
    if (statSync(path).isDirectory()) {
      return productionTextFiles(path)
    }
    return ['.png', '.ico'].includes(extname(path).toLowerCase()) ? [] : [path]
  })
}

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
  it('keeps runtime and injected author data on the neutral public identity', () => {
    expect(portfolioAuthor).toEqual(portfolioAuthorManifest)
    expect(portfolioAuthor).toEqual({
      account: 'niuniubumadaima',
      role: '项目作者 / 独立开发',
      avatar: '/assets/images/author/avatar.png',
      contacts: [
        { type: 'wechat', label: '微信', value: 'niuniubumadaima' },
        { type: 'xiaohongshu', label: '小红书', value: '牛牛VibeCoding' },
      ],
    })
    expect(getAuthorDisplayName()).toBe('niuniubumadaima')
    expect(getAuthorAvatarAlt()).toBe('niuniubumadaima 的头像')
    expect(getAuthorContactRows()).toEqual(portfolioAuthor.contacts)
  })

  it('exports no pending-profile model or optional author field accessors', () => {
    expect(Object.keys(authorData).sort()).toEqual([
      'getAuthorAvatarAlt',
      'getAuthorContactRows',
      'getAuthorDisplayName',
      'portfolioAuthor',
    ])
  })

  it('contains no former public name or pending-details residue in shipped portfolio text', () => {
    const files = [
      ...productionTextFiles(resolve(process.cwd(), 'apps/portfolio/src')),
      resolve(process.cwd(), 'apps/portfolio/index.html'),
    ]
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      expect(source, file).not.toMatch(
        /hi-nmy|待补充|AUTHOR_PENDING|getAuthorField|author-fact|author-section/i,
      )
    }
  })
})

describe('author profile panel', () => {
  it('uses the native modal lifecycle without fixed close timers', () => {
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

  it('exposes only the confirmed identity and contacts with no pending block', async () => {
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
    expect(wrapper.find('.author-account').text()).toBe('niuniubumadaima')
    expect(wrapper.find('.author-identity h3').text()).toBe('niuniubumadaima')
    expect(wrapper.find('.author-avatar').attributes('alt')).toBe('niuniubumadaima 的头像')
    expect(wrapper.findAll('.author-contact-row')).toHaveLength(2)
    expect(wrapper.find('[data-contact-type="wechat"]').text()).toContain('微信')
    expect(wrapper.find('[data-contact-type="wechat"]').text()).toContain('niuniubumadaima')
    expect(wrapper.find('[data-contact-type="xiaohongshu"]').text()).toContain('小红书')
    expect(wrapper.find('[data-contact-type="xiaohongshu"]').text()).toContain('牛牛VibeCoding')
    expect(wrapper.find('.author-fact-list').exists()).toBe(false)
    expect(wrapper.find('.author-section').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('待补充')
    expect(wrapper.text().toLowerCase()).not.toContain('github')
    expect(wrapper.find('a.author-github-link').exists()).toBe(false)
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
