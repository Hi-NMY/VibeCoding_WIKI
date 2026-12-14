const REQUIRED_STRING_FIELDS = ['slug', 'title', 'summary', 'updatedAt', 'mockNotice']
const REQUIRED_ARRAY_FIELDS = ['businessTypes', 'frameworks']
const PREVIEW_SIDES = ['front', 'admin']
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

function validateEntryPath(project, side) {
  const entry = project[side]
  assert(entry && typeof entry === 'object', `${project.slug}.${side} must be an object`)
  assert(typeof entry.available === 'boolean', `${project.slug}.${side}.available must be boolean`)
  assert(
    typeof entry.resetSupported === 'boolean',
    `${project.slug}.${side}.resetSupported must be boolean`,
  )

  if (!entry.available) {
    assert(
      entry.entryPath === null,
      `${project.slug}.${side}.entryPath must be null when unavailable`,
    )
    return
  }

  const namespace = `/demos/${project.slug}/${side}/`
  assert(
    typeof entry.entryPath === 'string' && entry.entryPath.startsWith(namespace),
    `${project.slug}.${side}.entryPath must stay inside ${namespace}`,
  )
  assert(!entry.entryPath.includes('..'), `${project.slug}.${side}.entryPath must not traverse`)
  assert(
    !entry.entryPath.includes('\\') &&
      !entry.entryPath.includes('//') &&
      !/^[a-z]+:/i.test(entry.entryPath),
    `${project.slug}.${side}.entryPath must be a deployment-relative path`,
  )
}

export function validateProjects(projects) {
  assert(Array.isArray(projects), 'Project manifest must be an array')

  const slugs = new Set()
  const deploymentPaths = new Set()

  for (const project of projects) {
    for (const field of REQUIRED_STRING_FIELDS) {
      assert(
        typeof project[field] === 'string' && project[field].trim().length > 0,
        `Project is missing required field: ${field}`,
      )
    }

    for (const field of REQUIRED_ARRAY_FIELDS) {
      assert(
        Array.isArray(project[field]) && project[field].length > 0,
        `Project field ${field} must be a non-empty array`,
      )
    }

    assert(SLUG_PATTERN.test(project.slug), `Invalid project slug: ${project.slug}`)
    assert(!slugs.has(project.slug), `Duplicate project slug: ${project.slug}`)
    slugs.add(project.slug)

    const parsedDate = new Date(`${project.updatedAt}T00:00:00Z`)
    assert(
      DATE_PATTERN.test(project.updatedAt) && !Number.isNaN(parsedDate.valueOf()),
      `Invalid updatedAt for ${project.slug}`,
    )

    assert(project.theme && typeof project.theme === 'object', `${project.slug}.theme is required`)
    for (const field of ['accent', 'surface', 'ink']) {
      assert(
        typeof project.theme[field] === 'string' &&
          HEX_COLOR_PATTERN.test(project.theme[field]),
        `${project.slug}.theme.${field} must be a six-digit hex color`,
      )
    }

    for (const side of PREVIEW_SIDES) {
      validateEntryPath(project, side)
      if (project[side].available) {
        assert(
          !deploymentPaths.has(project[side].entryPath),
          `Duplicate deployment path: ${project[side].entryPath}`,
        )
        deploymentPaths.add(project[side].entryPath)
      }
    }
  }

  return projects
}
