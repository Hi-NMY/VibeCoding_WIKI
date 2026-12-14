export const PREVIEW_PROTOCOL_VERSION = 1

export const PREVIEW_MESSAGE_TYPES = Object.freeze({
  RESET: 'portfolio:preview:reset',
  RESET_ACK: 'portfolio:preview:reset-ack',
  RUNTIME_ERROR: 'portfolio:preview:runtime-error',
})

const KNOWN_TYPES = new Set(Object.values(PREVIEW_MESSAGE_TYPES))

export function createResetRequest({ projectSlug, side, requestId }) {
  return {
    type: PREVIEW_MESSAGE_TYPES.RESET,
    version: PREVIEW_PROTOCOL_VERSION,
    requestId,
    projectSlug,
    side,
  }
}

export function createResetAcknowledgement({
  projectSlug,
  side,
  requestId,
  ok,
  message = '',
}) {
  return {
    type: PREVIEW_MESSAGE_TYPES.RESET_ACK,
    version: PREVIEW_PROTOCOL_VERSION,
    requestId,
    projectSlug,
    side,
    ok,
    message,
  }
}

export function createRuntimeError({ projectSlug, side, message }) {
  return {
    type: PREVIEW_MESSAGE_TYPES.RUNTIME_ERROR,
    version: PREVIEW_PROTOCOL_VERSION,
    projectSlug,
    side,
    message,
  }
}

export function parsePreviewMessage(data) {
  if (!data || typeof data !== 'object') {
    return null
  }

  if (
    data.version !== PREVIEW_PROTOCOL_VERSION ||
    !KNOWN_TYPES.has(data.type) ||
    typeof data.projectSlug !== 'string' ||
    !['front', 'admin'].includes(data.side)
  ) {
    return null
  }

  if (data.type === PREVIEW_MESSAGE_TYPES.RESET) {
    return typeof data.requestId === 'string' && data.requestId.length > 0 ? data : null
  }

  if (data.type === PREVIEW_MESSAGE_TYPES.RESET_ACK) {
    return typeof data.requestId === 'string' &&
      data.requestId.length > 0 &&
      typeof data.ok === 'boolean'
      ? data
      : null
  }

  return typeof data.message === 'string' && data.message.length > 0 ? data : null
}
