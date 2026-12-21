import {
  catalogRailCopy,
  createInitialCatalogFilterData,
  getCatalogBusinessCategoryOptions,
  getCatalogBusinessSubcategoryOptions,
  getCatalogPresenceOptions,
  getCatalogResultSummary,
} from '../apps/portfolio/src/data/catalogOptions.js'
import portfolioAuthorManifest from '../apps/portfolio/src/data/portfolioAuthor.json'
import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function renderSelectOptions(options, emptyLabel) {
  return [
    `<option value="">${escapeHtml(emptyLabel)}</option>`,
    ...options.map(
      (option) => `<option value="${escapeHtml(option.id)}">${escapeHtml(option.label)}</option>`,
    ),
  ].join('')
}

function renderPresenceOptions(options) {
  return options
    .map(
      (option) =>
        `<button class="existence-option" type="button" aria-pressed="false" data-presence-option="${escapeHtml(option.id)}"><svg class="existence-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg><span>${escapeHtml(option.label)}</span></button>`,
    )
    .join('')
}

function serializeInlineJson(value) {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029')
}

export function createPortfolioInitialShellTokens({ author, projects = portfolioProjects } = {}) {
  const resolvedAuthor = author ?? portfolioAuthorManifest
  const filterData = createInitialCatalogFilterData(projects)

  return Object.freeze({
    PORTFOLIO_AUTHOR_ACCOUNT: escapeHtml(resolvedAuthor.account),
    PORTFOLIO_AUTHOR_DISPLAY_NAME: escapeHtml(
      resolvedAuthor.displayName?.trim() || resolvedAuthor.account,
    ),
    PORTFOLIO_AUTHOR_ROLE: escapeHtml(resolvedAuthor.role),
    PORTFOLIO_AUTHOR_AVATAR: escapeHtml(resolvedAuthor.avatar.replace(/^\/+/, '')),
    PORTFOLIO_RAIL_BRAND_MARK: escapeHtml(catalogRailCopy.brandMark),
    PORTFOLIO_RAIL_BRAND_NAME: escapeHtml(catalogRailCopy.brandName),
    PORTFOLIO_RAIL_SEARCH_LABEL: escapeHtml(catalogRailCopy.searchLabel),
    PORTFOLIO_RAIL_SEARCH_PLACEHOLDER: escapeHtml(catalogRailCopy.searchPlaceholder),
    PORTFOLIO_RAIL_PRESENCE_LABEL: escapeHtml(catalogRailCopy.presenceLabel),
    PORTFOLIO_RAIL_PRESENCE_HINT: escapeHtml(catalogRailCopy.presenceAllHint),
    PORTFOLIO_RAIL_PRESENCE_OPTIONS: renderPresenceOptions(getCatalogPresenceOptions()),
    PORTFOLIO_RAIL_CATEGORY_LABEL: escapeHtml(catalogRailCopy.businessCategoryLabel),
    PORTFOLIO_RAIL_ALL_CATEGORY_LABEL: escapeHtml(catalogRailCopy.allBusinessCategoryLabel),
    PORTFOLIO_RAIL_CATEGORY_OPTIONS: renderSelectOptions(
      getCatalogBusinessCategoryOptions(projects),
      catalogRailCopy.allBusinessCategoryLabel,
    ),
    PORTFOLIO_RAIL_SUBCATEGORY_LABEL: escapeHtml(catalogRailCopy.businessSubcategoryLabel),
    PORTFOLIO_RAIL_ALL_SUBCATEGORY_LABEL: escapeHtml(catalogRailCopy.allBusinessSubcategoryLabel),
    PORTFOLIO_RAIL_SUBCATEGORY_OPTIONS: renderSelectOptions(
      getCatalogBusinessSubcategoryOptions(projects),
      catalogRailCopy.allBusinessSubcategoryLabel,
    ),
    PORTFOLIO_RAIL_CLEAR_LABEL: escapeHtml(catalogRailCopy.clearLabel),
    PORTFOLIO_RAIL_NOTE_TITLE: escapeHtml(catalogRailCopy.noteTitle),
    PORTFOLIO_RAIL_NOTE: escapeHtml(catalogRailCopy.note),
    PORTFOLIO_RAIL_SIMULATION_NOTICE: escapeHtml(catalogRailCopy.simulationNotice),
    PORTFOLIO_RAIL_DEMAND_ENTRY: escapeHtml(catalogRailCopy.demandEntryLabel),
    PORTFOLIO_RAIL_CONSULTATION_ENTRY: escapeHtml(catalogRailCopy.consultationEntryLabel),
    PORTFOLIO_RAIL_RESULT_SUMMARY: escapeHtml(
      getCatalogResultSummary(projects.length, projects.length),
    ),
    PORTFOLIO_INITIAL_CATALOG_DATA: serializeInlineJson(filterData),
  })
}

export function injectPortfolioInitialShell(html, { author, projects = portfolioProjects } = {}) {
  const tokens = createPortfolioInitialShellTokens({ author, projects })
  let output = html

  for (const [name, value] of Object.entries(tokens)) {
    output = output.replaceAll(`__${name}__`, value)
  }

  const unresolved = output.match(/__PORTFOLIO_[A-Z0-9_]+__/g)
  if (unresolved) {
    throw new Error(
      `Portfolio entry has unresolved manifest placeholders: ${[...new Set(unresolved)].join(', ')}`,
    )
  }

  return output
}

export function createPortfolioInitialShellPlugin({ author, projects = portfolioProjects } = {}) {
  return {
    name: 'portfolio-initial-shell',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return injectPortfolioInitialShell(html, { author, projects })
      },
    },
  }
}
