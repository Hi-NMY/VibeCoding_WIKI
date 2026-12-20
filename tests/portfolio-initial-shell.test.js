import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  catalogRailCopy,
  createInitialCatalogFilterData,
  getCatalogBusinessTypes,
  getCatalogFrameworks,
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
  '<span>__PORTFOLIO_RAIL_BUSINESS_LABEL__</span>',
  '<span>__PORTFOLIO_RAIL_FRAMEWORK_LABEL__</span>',
  '<span>__PORTFOLIO_RAIL_PREVIEW_SIDE_LABEL__</span>',
  '<span>__PORTFOLIO_RAIL_CLEAR_LABEL__</span>',
  '<strong>__PORTFOLIO_RAIL_NOTE_TITLE__</strong>',
  '<p>__PORTFOLIO_RAIL_NOTE__</p>',
  '<p>__PORTFOLIO_RAIL_SIMULATION_NOTICE__</p>',
  '<div>__PORTFOLIO_RAIL_DEMAND_ENTRY__</div>',
  '<div>__PORTFOLIO_RAIL_CONSULTATION_ENTRY__</div>',
  '<select>__PORTFOLIO_RAIL_BUSINESS_OPTIONS__</select>',
  '<select>__PORTFOLIO_RAIL_FRAMEWORK_OPTIONS__</select>',
  '<div>__PORTFOLIO_RAIL_SIDE_OPTIONS__</div>',
  '<p>__PORTFOLIO_RAIL_RESULT_SUMMARY__</p>',
  '<script type="application/json">__PORTFOLIO_INITIAL_CATALOG_DATA__</script>',
].join('')

describe('portfolio initial shell injection', () => {
  it('uses the runtime author and project manifests as its only data source', () => {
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
    for (const businessType of getCatalogBusinessTypes(portfolioProjects)) {
      expect(tokens.PORTFOLIO_RAIL_BUSINESS_OPTIONS).toContain(
        `value="${businessType}">${businessType}</option>`,
      )
    }
    for (const framework of getCatalogFrameworks(portfolioProjects)) {
      expect(tokens.PORTFOLIO_RAIL_FRAMEWORK_OPTIONS).toContain(
        `value="${framework}">${framework}</option>`,
      )
    }

    const serialized = JSON.parse(tokens.PORTFOLIO_INITIAL_CATALOG_DATA)
    expect(serialized).toEqual(createInitialCatalogFilterData(portfolioProjects))
    expect(JSON.stringify(serialized)).not.toContain('summary')
    expect(JSON.stringify(serialized)).not.toContain('theme')
  })

  it('replaces every semantic placeholder and exposes the plugin to Vite', () => {
    const html = injectPortfolioInitialShell(placeholderTemplate)
    expect(html).not.toMatch(/__PORTFOLIO_[A-Z0-9_]+__/)
    expect(html).toContain(`src="${portfolioAuthor.avatar}"`)
    expect(html).toContain(portfolioAuthor.account)
    expect(html).toContain(catalogRailCopy.note)
    expect(html).toContain(catalogRailCopy.simulationNotice)
    expect(html).toContain(catalogRailCopy.demandEntryLabel)
    expect(html).toContain(catalogRailCopy.consultationEntryLabel)
    expect(html).toContain(catalogRailCopy.searchPlaceholder)

    const plugin = createPortfolioInitialShellPlugin()
    expect(plugin.name).toBe('portfolio-initial-shell')
    expect(plugin.transformIndexHtml.order).toBe('post')
    expect(plugin.transformIndexHtml.handler(placeholderTemplate)).toBe(html)
  })

  it('escapes injected copy and keeps only filter fields in inline data', () => {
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
        businessTypes: ['A&B', '<unsafe>'],
        frameworks: ['Vue <3'],
      },
    ]

    const html = injectPortfolioInitialShell(placeholderTemplate, { author, projects })
    expect(html).toContain('alt="">')
    expect(html).toContain('data-display-name="Name &quot;&lt;unsafe&gt;&quot;"')
    expect(html).toContain('<small>Role &amp; &lt;tag&gt;</small>')
    expect(html).toContain('value="A&amp;B">A&amp;B</option>')
    expect(html).toContain('value="Vue &lt;3">Vue &lt;3</option>')
    expect(html).not.toContain('</script><script>alert(1)</script>')
    expect(html).toContain('Title \\u003c/script\\u003e\\u003cscript\\u003ealert(1)')
  })

  it('keeps the configured avatar available through the public asset path', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(process.cwd(), 'apps/portfolio/src/data/portfolioAuthor.json'), 'utf8'),
    )
    expect(manifest.avatar).toBe('/assets/images/author/hi-nmy-github-avatar.png')
    expect(
      existsSync(
        resolve(process.cwd(), 'apps/portfolio/public', manifest.avatar.replace(/^\//, '')),
      ),
    ).toBe(true)
  })

  it('keeps the injected avatar root-absolute on deep direct routes', () => {
    const html = injectPortfolioInitialShell(placeholderTemplate)
    const src = html.match(/<img src="([^"]+)"/)?.[1]

    expect(src).toBe('/assets/images/author/hi-nmy-github-avatar.png')
    expect(new URL(src, 'https://portfolio.test/projects/pet-toy-store').pathname).toBe(
      '/assets/images/author/hi-nmy-github-avatar.png',
    )
  })
})
