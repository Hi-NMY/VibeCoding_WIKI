import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import AuthorProfilePanel from '../apps/portfolio/src/components/AuthorProfilePanel.vue'
import {
  AUTHOR_PENDING_LABEL,
  getAuthorDisplayName,
  getAuthorFieldRows,
  portfolioAuthor,
} from '../apps/portfolio/src/data/author.js'

let wrapper

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  document.body.style.overflow = ''
})

describe('portfolio author data', () => {
  it('contains only the verified public account, avatar, URL, and explicit pending fields', () => {
    expect(portfolioAuthor.account).toBe('Hi-NMY')
    expect(portfolioAuthor.githubUrl).toBe('https://github.com/Hi-NMY')
    expect(portfolioAuthor.avatar).toContain('hi-nmy-github-avatar')
    expect(portfolioAuthor.role).toBe('项目作者 / 独立开发')
    expect(portfolioAuthor.focusAreas).toEqual(['多商家电商', '品牌与内容型商城', '社区与经营流程'])
    expect(getAuthorDisplayName()).toBe('Hi-NMY')

    const fields = getAuthorFieldRows()
    expect(fields).toHaveLength(4)
    expect(fields.every((field) => field.pending)).toBe(true)
    expect(fields.every((field) => field.value === AUTHOR_PENDING_LABEL)).toBe(true)
  })

  it('uses configured optional values and keeps omitted fields visibly pending', () => {
    const configuredAuthor = {
      ...portfolioAuthor,
      displayName: '配置名称',
      introduction: '一段已经确认的简介',
      location: '',
      contact: '',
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
    expect(values.contact).toMatchObject({
      value: AUTHOR_PENDING_LABEL,
      pending: true,
    })
  })
})

describe('author profile panel', () => {
  it('exposes an accessible dialog with verified facts and clear pending labels', async () => {
    wrapper = mount(AuthorProfilePanel, {
      props: { open: false, author: portfolioAuthor },
      attachTo: document.body,
    })
    const trigger = document.createElement('button')
    trigger.textContent = '打开作者资料'
    document.body.appendChild(trigger)
    trigger.focus()

    await wrapper.setProps({ open: true })
    await nextTick()

    const panel = wrapper.find('[role="dialog"]')
    expect(panel.attributes('aria-modal')).toBe('true')
    expect(panel.attributes('aria-labelledby')).toBe('author-panel-title')
    expect(wrapper.find('.author-layer').attributes('aria-hidden')).toBe('false')
    expect(wrapper.find('.author-avatar').attributes('alt')).toBe('Hi-NMY 的 GitHub 头像')
    expect(wrapper.find('.author-github-link').attributes('href')).toBe('https://github.com/Hi-NMY')
    expect(wrapper.text()).toContain('项目作者 / 独立开发')
    expect(wrapper.text()).toContain('多商家电商')
    expect(wrapper.findAll('.author-fact-row dd.is-pending')).toHaveLength(4)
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
    const githubLink = wrapper.find('.author-github-link').element
    const panel = wrapper.find('.author-panel')

    githubLink.focus()
    await panel.trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(closeButton)

    closeButton.focus()
    await panel.trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(githubLink)

    await panel.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('close')).toHaveLength(1)

    await wrapper.setProps({ open: false })
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')

    await wrapper.find('.author-layer').trigger('transitionend', {
      propertyName: 'visibility',
    })
    await nextTick()
    expect(document.activeElement).toBe(trigger)
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingRight).toBe('')
  })
})
