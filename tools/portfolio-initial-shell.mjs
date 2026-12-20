import {
  catalogRailCopy,
  catalogSideOptions,
  createInitialCatalogFilterData,
  getCatalogBusinessTypes,
  getCatalogFrameworks,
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

function renderSelectOptions(values, emptyLabel) {
  return [
    `<option value="">${escapeHtml(emptyLabel)}</option>`,
    ...values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`),
  ].join('')
}

function renderSideOptions() {
  return catalogSideOptions
    .map(
      (option, index) =>
        `<button class="side-option" type="button" aria-pressed="${index === 0}" data-side-option="${escapeHtml(option.value)}">${escapeHtml(option.label)}</button>`,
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
    PORTFOLIO_RAIL_BUSINESS_LABEL: escapeHtml(catalogRailCopy.businessLabel),
    PORTFOLIO_RAIL_FRAMEWORK_LABEL: escapeHtml(catalogRailCopy.frameworkLabel),
    PORTFOLIO_RAIL_PREVIEW_SIDE_LABEL: escapeHtml(catalogRailCopy.previewSideLabel),
    PORTFOLIO_RAIL_CLEAR_LABEL: escapeHtml(catalogRailCopy.clearLabel),
    PORTFOLIO_RAIL_NOTE_TITLE: escapeHtml(catalogRailCopy.noteTitle),
    PORTFOLIO_RAIL_NOTE: escapeHtml(catalogRailCopy.note),
    PORTFOLIO_RAIL_SIMULATION_NOTICE: escapeHtml(catalogRailCopy.simulationNotice),
    PORTFOLIO_RAIL_DEMAND_ENTRY: escapeHtml(catalogRailCopy.demandEntryLabel),
    PORTFOLIO_RAIL_CONSULTATION_ENTRY: escapeHtml(catalogRailCopy.consultationEntryLabel),
    PORTFOLIO_RAIL_RESULT_SUMMARY: escapeHtml(
      getCatalogResultSummary(projects.length, false, projects.length),
    ),
    PORTFOLIO_RAIL_BUSINESS_OPTIONS: renderSelectOptions(
      getCatalogBusinessTypes(projects),
      catalogRailCopy.allBusinessLabel,
    ),
    PORTFOLIO_RAIL_FRAMEWORK_OPTIONS: renderSelectOptions(
      getCatalogFrameworks(projects),
      catalogRailCopy.allFrameworkLabel,
    ),
    PORTFOLIO_RAIL_SIDE_OPTIONS: renderSideOptions(),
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
