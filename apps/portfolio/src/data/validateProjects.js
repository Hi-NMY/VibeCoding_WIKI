import { PORTFOLIO_CONFIG, PORTFOLIO_CONFIG_VERSION } from './projects.js'

const ID_PATTERN = /^[a-z][a-zA-Z0-9-]*$/
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i
const PREVIEW_SIDES = ['front', 'admin']
const REQUIRED_STRINGS = [
  'slug',
  'title',
  'summary',
  'cardSummary',
  'updatedAt',
  'businessSubcategoryId',
  'screenshot',
  'screenshotAlt',
]
const REQUIRED_LISTS = ['frameworks', 'features', 'businessCategoryIds']

function assert(condition, subject, field, message) {
  if (!condition) {
    throw new Error(`${subject}.${field} ${message}`)
  }
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function projectSubject(project, index) {
  const slug =
    typeof project?.slug === 'string' && SLUG_PATTERN.test(project.slug)
      ? project.slug
      : `#${index}`
  return `Portfolio project ${slug}`
}

function isCalendarDate(value) {
  const match = DATE_PATTERN.exec(value)
  if (!match) {
    return false
  }
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

function isSafePath(value, prefix) {
  return (
    typeof value === 'string' &&
    value.startsWith(prefix) &&
    !value.includes('..') &&
    !value.includes('\\') &&
    !value.includes('//') &&
    !/^[a-z]+:/i.test(value)
  )
}

function validateOptions(options, field) {
  assert(
    Array.isArray(options) && options.length > 0,
    'Portfolio config',
    field,
    'must be a non-empty array',
  )
  const ids = new Set()
  options.forEach((option, index) => {
    const subject = `Portfolio config ${field}[${index}]`
    assert(isRecord(option), subject, 'id', 'must reference an option object')
    assert(
      typeof option.id === 'string' && ID_PATTERN.test(option.id),
      subject,
      'id',
      'must be a stable identifier',
    )
    assert(!ids.has(option.id), subject, 'id', `duplicates ${option.id}`)
    assert(
      typeof option.label === 'string' && option.label.trim().length > 0,
      subject,
      'label',
      'must be a non-empty string',
    )
    ids.add(option.id)
  })
  return ids
}

function validatePreview(project, side, subject, deploymentPaths) {
  const preview = project.previews?.[side]
  const field = `previews.${side}`
  assert(isRecord(preview), subject, field, 'must be an object')
  assert(typeof preview.available === 'boolean', subject, `${field}.available`, 'must be boolean')
  assert(
    typeof preview.resetSupported === 'boolean',
    subject,
    `${field}.resetSupported`,
    'must be boolean',
  )

  if (!preview.available) {
    assert(
      preview.entryPath === null,
      subject,
      `${field}.entryPath`,
      'must be null when unpublished',
    )
    return
  }

  const namespace = `/demos/${project.slug}/${side}/`
  assert(
    isSafePath(preview.entryPath, namespace),
    subject,
    `${field}.entryPath`,
    `must stay inside ${namespace}`,
  )
  assert(
    !deploymentPaths.has(preview.entryPath),
    subject,
    `${field}.entryPath`,
    `duplicates deployment path ${preview.entryPath}`,
  )
  deploymentPaths.add(preview.entryPath)
}

export function validateProjects(projects, config = PORTFOLIO_CONFIG) {
  assert(Array.isArray(projects), 'Portfolio config', 'projects', 'must be an array')
  const categoryIds = validateOptions(config.businessCategories, 'businessCategories')
  const subcategoryIds = validateOptions(config.businessSubcategories, 'businessSubcategories')
  const presenceIds = validateOptions(config.presenceOptions, 'presenceOptions')
  const slugs = new Set()
  const deploymentPaths = new Set()

  projects.forEach((project, index) => {
    const subject = projectSubject(project, index)
    assert(isRecord(project), subject, 'record', 'must be an object')

    for (const field of REQUIRED_STRINGS) {
      assert(
        typeof project[field] === 'string' && project[field].trim().length > 0,
        subject,
        field,
        'must be a non-empty string',
      )
    }
    for (const field of REQUIRED_LISTS) {
      assert(
        Array.isArray(project[field]) &&
          project[field].length > 0 &&
          project[field].every((value) => typeof value === 'string' && value.trim()),
        subject,
        field,
        'must be a non-empty array of strings',
      )
    }

    assert(SLUG_PATTERN.test(project.slug), subject, 'slug', 'must be a stable English slug')
    assert(!slugs.has(project.slug), subject, 'slug', `duplicates ${project.slug}`)
    slugs.add(project.slug)

    assert(
      isCalendarDate(project.updatedAt),
      subject,
      'updatedAt',
      'must be a real ISO calendar date',
    )
    assert(
      project.businessCategoryIds.every((id) => categoryIds.has(id)),
      subject,
      'businessCategoryIds',
      'must reference configured categories',
    )
    assert(
      subcategoryIds.has(project.businessSubcategoryId),
      subject,
      'businessSubcategoryId',
      'must reference exactly one configured subcategory',
    )

    assert(isRecord(project.presence), subject, 'presence', 'must be an object')
    for (const id of presenceIds) {
      assert(
        typeof project.presence[id] === 'boolean',
        subject,
        `presence.${id}`,
        'must be an explicit boolean',
      )
    }
    for (const key of Object.keys(project.presence)) {
      assert(presenceIds.has(key), subject, `presence.${key}`, 'is not a configured presence ID')
    }

    assert(isRecord(project.previews), subject, 'previews', 'must be an object')
    for (const side of PREVIEW_SIDES) {
      validatePreview(project, side, subject, deploymentPaths)
    }

    assert(
      isSafePath(project.screenshot, '/assets/images/projects/'),
      subject,
      'screenshot',
      'must use a safe public project asset path',
    )
    assert(isRecord(project.theme), subject, 'theme', 'must be an object')
    for (const field of ['accent', 'surface', 'ink']) {
      assert(
        typeof project.theme[field] === 'string' && HEX_COLOR_PATTERN.test(project.theme[field]),
        subject,
        `theme.${field}`,
        'must be a six-digit hex color',
      )
    }
  })

  return projects
}

export function validatePortfolioConfig(config = PORTFOLIO_CONFIG) {
  assert(isRecord(config), 'Portfolio config', 'root', 'must be an object')
  assert(
    config.version === PORTFOLIO_CONFIG_VERSION,
    'Portfolio config',
    'version',
    `must equal ${PORTFOLIO_CONFIG_VERSION}`,
  )
  assert(
    typeof config.mockNotice === 'string' && config.mockNotice.trim(),
    'Portfolio config',
    'mockNotice',
    'must be a non-empty string',
  )
  validateProjects(config.projects, config)
  return config
}
