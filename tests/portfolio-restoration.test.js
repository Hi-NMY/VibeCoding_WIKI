import { describe, expect, it, vi } from 'vitest'

import {
  applyPortfolioEntryRestoration,
  clampEntryScroll,
  createPortfolioRestorationCoordinator,
  resolvePortfolioFocusTarget,
  setManualScrollRestoration,
} from '../apps/portfolio/src/utils/portfolioRestoration.js'

function createTarget(rect, events) {
  const target = {
    focus: vi.fn((options) => events.push(['focus', options])),
    getBoundingClientRect: vi.fn(() => {
      events.push(['measure'])
      return rect
    }),
    scrollIntoView: vi.fn((options) => events.push(['visibility', options])),
  }
  return target
}

describe('portfolio entry restoration', () => {
  it('sets manual browser scroll restoration', () => {
    const historyObject = { scrollRestoration: 'auto' }
    expect(setManualScrollRestoration(historyObject)).toBe('auto')
    expect(historyObject.scrollRestoration).toBe('manual')
  })

  it('clamps invalid and out-of-range scroll values', () => {
    expect(clampEntryScroll(-20, 500)).toBe(0)
    expect(clampEntryScroll(900, 500)).toBe(500)
    expect(clampEntryScroll(Number.NaN, 500)).toBe(0)
  })

  it('prepares filters, restores base scroll, checks visibility, then focuses without scrolling', () => {
    const events = []
    const target = createTarget({ top: -100, bottom: 160 }, events)
    const windowObject = {
      innerHeight: 1000,
      scrollTo: vi.fn((options) => events.push(['scroll', options])),
    }
    const documentObject = {
      activeElement: null,
      documentElement: { scrollHeight: 5000 },
      querySelector: vi.fn((selector) => {
        events.push(['query', selector])
        return target
      }),
    }
    target.focus.mockImplementation((options) => {
      events.push(['focus', options])
      documentObject.activeElement = target
    })

    const result = applyPortfolioEntryRestoration(
      {
        scrollY: 9000,
        focus: { type: 'catalog-project', slug: 'pet-toy-store' },
      },
      {
        windowObject,
        documentObject,
        prepareView: () => events.push(['prepare']),
      },
    )

    expect(events.map(([name]) => name)).toEqual([
      'prepare',
      'scroll',
      'query',
      'measure',
      'visibility',
      'focus',
    ])
    expect(windowObject.scrollTo).toHaveBeenCalledWith({ left: 0, top: 4000, behavior: 'auto' })
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: 'center', inline: 'nearest' })
    expect(target.focus).toHaveBeenCalledWith({ preventScroll: true })
    expect(result).toMatchObject({
      adjustedToVisible: true,
      focused: true,
      scrollY: 4000,
    })
  })

  it('does not focus or adjust visibility when a typed target is missing', () => {
    const documentObject = {
      documentElement: { scrollHeight: 1400 },
      querySelector: vi.fn(() => null),
      activeElement: null,
    }
    const result = applyPortfolioEntryRestoration(
      {
        scrollY: 300,
        focus: { type: 'detail-preview', side: 'admin' },
      },
      {
        windowObject: { innerHeight: 800, scrollTo: vi.fn() },
        documentObject,
      },
    )

    expect(documentObject.querySelector).toHaveBeenCalledWith('[data-preview-side="admin"]')
    expect(result).toMatchObject({
      adjustedToVisible: false,
      focused: false,
      focusTarget: null,
      scrollY: 300,
    })
  })

  it('resolves detail and preview return links through stable data attributes', () => {
    const documentObject = {
      querySelector: vi.fn((selector) => selector),
    }
    expect(resolvePortfolioFocusTarget({ type: 'detail-return' }, documentObject)).toBe(
      '[data-portfolio-return="detail"]',
    )
    expect(resolvePortfolioFocusTarget({ type: 'preview-return' }, documentObject)).toBe(
      '[data-portfolio-return="preview"]',
    )
    expect(
      resolvePortfolioFocusTarget({ type: 'catalog-project', slug: 'Bad Slug!' }, documentObject),
    ).toBeNull()
  })

  it('restores and saves the current ledger entry', () => {
    let currentEntry = { scrollY: 120, focus: null }
    const ledger = {
      current: () => currentEntry,
      updateCurrent: vi.fn((patch) => {
        currentEntry = { ...currentEntry, ...patch }
        return currentEntry
      }),
    }
    const windowObject = { innerHeight: 800, scrollY: 240, scrollTo: vi.fn() }
    const coordinator = createPortfolioRestorationCoordinator({
      ledger,
      windowObject,
      documentObject: {
        documentElement: { scrollHeight: 2000 },
        querySelector: vi.fn(() => null),
      },
      historyObject: { scrollRestoration: 'auto' },
    })

    coordinator.restoreCurrent({ restoreFocus: false })
    expect(windowObject.scrollTo).toHaveBeenCalledWith({ left: 0, top: 120, behavior: 'auto' })
    coordinator.saveCurrent({ focus: { type: 'detail-return' } })
    expect(ledger.updateCurrent).toHaveBeenCalledWith({
      scrollY: 240,
      focus: { type: 'detail-return' },
    })
  })
})
