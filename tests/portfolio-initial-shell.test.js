import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  catalogRailCopy,
  createInitialCatalogFilterData,
  getCatalogBusinessCategoryOptions,
  getCatalogBusinessSubcategoryOptions,
  getCatalogPresenceOptions,
} from '../apps/portfolio/src/data/catalogOptions.js'
import { portfolioAuthor } from '../apps/portfolio/src/data/author.js'
import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'
import {
  createPortfolioInitialShellPlugin,
  createPortfolioInitialShellTokens,
  injectPortfolioInitialShell,
} from '../tools/portfolio-initial-shell.mjs'

const placeholderTemplate = [
  '<img src="/__PORTFOLIO_AUTHOR_AVATAR__" alt="">',
  '<strong>__PORTFOLIO_AUTHOR_ACCOUNT__</strong>',
  '<small>__PORTFOLIO_AUTHOR_ROLE__</small>',
  '<span data-display-name="__PORTFOLIO_AUTHOR_DISPLAY_NAME__"></span>',
  '<span>__PORTFOLIO_RAIL_BRAND_MARK__</span>',
  '<span>__PORTFOLIO_RAIL_BRAND_NAME__</span>',
  '<label>__PORTFOLIO_RAIL_SEARCH_LABEL__</label>',
  '<input placeholder="__PORTFOLIO_RAIL_SEARCH_PLACEHOLDER__">',
  '<span>__PORTFOLIO_RAIL_PRESENCE_LABEL__</span>',
  '<span>__PORTFOLIO_RAIL_PRESENCE_HINT__</span>',
  '<div>__PORTFOLIO_RAIL_PRESENCE_OPTIONS__</div>',
  '<span>__PORTFOLIO_RAIL_CATEGORY_LABEL__</span>',
  '<span>__PORTFOLIO_RAIL_ALL_CATEGORY_LABEL__</span>',
  '<select>__PORTFOLIO_RAIL_CATEGORY_OPTIONS__</select>',
  '<span>__PORTFOLIO_RAIL_SUBCATEGORY_LABEL__</span>',
  '<span>__PORTFOLIO_RAIL_ALL_SUBCATEGORY_LABEL__</span>',
  '<select>__PORTFOLIO_RAIL_SUBCATEGORY_OPTIONS__</select>',
  '<span>__PORTFOLIO_RAIL_CLEAR_LABEL__</span>',
  '<strong>__PORTFOLIO_RAIL_NOTE_TITLE__</strong>',
  '<p>__PORTFOLIO_RAIL_NOTE__</p>',
  '<p>__PORTFOLIO_RAIL_SIMULATION_NOTICE__</p>',
  '<div>__PORTFOLIO_RAIL_DEMAND_ENTRY__</div>',
  '<div>__PORTFOLIO_RAIL_CONSULTATION_ENTRY__</div>',
  '<p>__PORTFOLIO_RAIL_RESULT_SUMMARY__</p>',
  '<script type="application/json">__PORTFOLIO_INITIAL_CATALOG_DATA__</script>',
].join('')

describe('portfolio initial shell injection', () => {
  it('projects runtime author and configuration into the initial rail tokens', () => {
    const tokens = createPortfolioInitialShellTokens()

    expect(tokens.PORTFOLIO_AUTHOR_ACCOUNT).toBe(portfolioAuthor.account)
    expect(tokens.PORTFOLIO_AUTHOR_ROLE).toBe(portfolioAuthor.role)
    expect(tokens.PORTFOLIO_AUTHOR_AVATAR).toBe(portfolioAuthor.avatar.replace(/^\/+/, ''))
    expect(tokens.PORTFOLIO_RAIL_RESULT_SUMMARY).toBe(`共 ${portfolioProjects.length} 个项目`)
    expect(tokens.PORTFOLIO_RAIL_SIMULATION_NOTICE).toBe(
      '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求',
    )
    expect(tokens.PORTFOLIO_RAIL_DEMAND_ENTRY).toBe('若没有你中意的项目，请点击 说出需求')
    expect(tokens.PORTFOLIO_RAIL_CONSULTATION_ENTRY).toBe('对项目有疑问？想咨询？，请点击联系我')

    for (const option of getCatalogPresenceOptions()) {
      expect(tokens.PORTFOLIO_RAIL_PRESENCE_OPTIONS).toContain(
        `data-presence-option="${option.id}"`,
      )
      expect(tokens.PORTFOLIO_RAIL_PRESENCE_OPTIONS).toContain(option.label)
    }
    for (const option of getCatalogBusinessCategoryOptions(portfolioProjects)) {
      expect(tokens.PORTFOLIO_RAIL_CATEGORY_OPTIONS).toContain(
        `value="${option.id}">${option.label}</option>`,
      )
    }
    for (const option of getCatalogBusinessSubcategoryOptions(portfolioProjects)) {
      expect(tokens.PORTFOLIO_RAIL_SUBCATEGORY_OPTIONS).toContain(
        `value="${option.id}">${option.label}</option>`,
      )
    }

    const serialized = JSON.parse(tokens.PORTFOLIO_INITIAL_CATALOG_DATA)
    expect(serialized).toEqual(createInitialCatalogFilterData(portfolioProjects))
    expect(serialized[0]).toEqual({
      slug: 'camping-gear-marketplace',
      title: '露营装备商城系统',
      presence: { front: true, admin: true, miniProgram: false },
      businessCategoryIds: ['marketplace', 'community'],
      businessSubcategoryId: 'outdoor-camping',
    })
    expect(JSON.stringify(serialized)).not.toContain('summary')
    expect(JSON.stringify(serialized)).not.toContain('theme')
    expect(JSON.stringify(serialized)).not.toContain('frameworks')
    expect(JSON.stringify(serialized)).not.toContain('previews')
  })

  it('replaces every semantic placeholder and exposes the Vite plugin', () => {
    const html = injectPortfolioInitialShell(placeholderTemplate)
    expect(html).not.toMatch(/__PORTFOLIO_[A-Z0-9_]+__/)
    expect(html).toContain(`src="${portfolioAuthor.avatar}"`)
    expect(html).toContain(portfolioAuthor.account)
    expect(html).toContain(catalogRailCopy.note)
    expect(html).toContain(catalogRailCopy.simulationNotice)
    expect(html).toContain(catalogRailCopy.demandEntryLabel)
    expect(html).toContain(catalogRailCopy.consultationEntryLabel)
    expect(html).toContain(catalogRailCopy.searchPlaceholder)
    expect(html).toContain('data-presence-option="miniProgram"')

    const plugin = createPortfolioInitialShellPlugin()
    expect(plugin.name).toBe('portfolio-initial-shell')
    expect(plugin.transformIndexHtml.order).toBe('post')
    expect(plugin.transformIndexHtml.handler(placeholderTemplate)).toBe(html)
  })

  it('escapes injected copy and carries only validated filter fields in inline data', () => {
    const author = {
      ...portfolioAuthor,
      account: 'A&B',
      displayName: 'Name "<unsafe>"',
      role: 'Role & <tag>',
    }
    const projects = [
      {
        ...portfolioProjects[0],
        title: 'Title </script><script>alert(1)</script>',
      },
    ]

    const html = injectPortfolioInitialShell(placeholderTemplate, { author, projects })
    expect(html).toContain('alt="">')
    expect(html).toContain('data-display-name="Name &quot;&lt;unsafe&gt;&quot;"')
    expect(html).toContain('<small>Role &amp; &lt;tag&gt;</small>')
    expect(html).not.toContain('</script><script>alert(1)</script>')
    expect(html).toContain('Title \\u003c/script\\u003e\\u003cscript\\u003ealert(1)')
  })

  it('keeps the neutral avatar and project screenshots on root-absolute public paths', () => {
    expect(portfolioAuthor.avatar).toBe('/assets/images/author/avatar.png')
    expect(
      existsSync(
        resolve(process.cwd(), 'apps/portfolio/public', portfolioAuthor.avatar.replace(/^\//, '')),
      ),
    ).toBe(true)
    for (const project of portfolioProjects) {
      expect(project.screenshot).toBe(`/assets/images/projects/${project.slug}.png`)
      expect(
        existsSync(
          resolve(process.cwd(), 'apps/portfolio/public', project.screenshot.replace(/^\//, '')),
        ),
      ).toBe(true)
    }

    const html = injectPortfolioInitialShell(placeholderTemplate)
    const src = html.match(/<img src="([^"]+)"/)?.[1]
    expect(src).toBe('/assets/images/author/avatar.png')
    expect(new URL(src, 'https://portfolio.test/projects/pet-toy-store').pathname).toBe(
      '/assets/images/author/avatar.png',
    )
  })

  it('keeps the real index template placeholder-only and aligned with the new rail', () => {
    const source = readFileSync(resolve(process.cwd(), 'apps/portfolio/index.html'), 'utf8')
    const html = injectPortfolioInitialShell(source)

    expect(source).toContain('__PORTFOLIO_RAIL_PRESENCE_OPTIONS__')
    expect(source).toContain('__PORTFOLIO_RAIL_CATEGORY_OPTIONS__')
    expect(source).toContain('__PORTFOLIO_RAIL_SUBCATEGORY_OPTIONS__')
    expect(source).not.toMatch(/__PORTFOLIO_RAIL_(?:FRAMEWORK|PREVIEW_SIDE|SIDE_OPTIONS)/)
    expect(html).not.toMatch(/__PORTFOLIO_[A-Z0-9_]+__/)
    expect(html).not.toContain('data-side-option')
    expect(html).not.toContain('name="framework"')
    expect(html).not.toContain('Hi-NMY')
    expect(html).not.toContain('待补充')
  })
})
