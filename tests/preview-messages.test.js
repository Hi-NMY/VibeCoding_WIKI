import { describe, expect, it } from 'vitest'

import {
  PREVIEW_MESSAGE_TYPES,
  PREVIEW_PROTOCOL_VERSION,
  createPreviewReady,
  createResetAcknowledgement,
  createResetRequest,
  createRuntimeError,
  parsePreviewMessage,
} from '../apps/portfolio/src/lib/previewMessages.js'

describe('preview message protocol', () => {
  it('accepts versioned reset requests, acknowledgements, and runtime errors', () => {
    expect(
      parsePreviewMessage(
        createPreviewReady({
          projectSlug: 'pet-toy-store',
          side: 'front',
          requestId: 'preview-1',
        }),
      ),
    ).toMatchObject({
      type: PREVIEW_MESSAGE_TYPES.READY,
      requestId: 'preview-1',
    })

    expect(
      parsePreviewMessage(
        createResetRequest({
          projectSlug: 'pet-toy-store',
          side: 'front',
          requestId: 'request-1',
        }),
      ),
    ).toMatchObject({
      type: PREVIEW_MESSAGE_TYPES.RESET,
      version: PREVIEW_PROTOCOL_VERSION,
      requestId: 'request-1',
    })

    expect(
      parsePreviewMessage(
        createResetAcknowledgement({
          projectSlug: 'pet-toy-store',
          side: 'front',
          requestId: 'request-1',
          ok: true,
        }),
      ),
    ).toMatchObject({ type: PREVIEW_MESSAGE_TYPES.RESET_ACK, ok: true })

    expect(
      parsePreviewMessage(
        createRuntimeError({
          projectSlug: 'pet-toy-store',
          side: 'admin',
          message: 'Runtime failed',
        }),
      ),
    ).toMatchObject({ type: PREVIEW_MESSAGE_TYPES.RUNTIME_ERROR })
  })

  it.each([
    null,
    'reset',
    {},
    { type: PREVIEW_MESSAGE_TYPES.RESET, version: 99 },
    {
      type: 'unknown:message',
      version: PREVIEW_PROTOCOL_VERSION,
      projectSlug: 'pet-toy-store',
      side: 'front',
    },
    {
      type: PREVIEW_MESSAGE_TYPES.READY,
      version: PREVIEW_PROTOCOL_VERSION,
      projectSlug: 'pet-toy-store',
      side: 'front',
      requestId: '',
    },
    {
      type: PREVIEW_MESSAGE_TYPES.RESET_ACK,
      version: PREVIEW_PROTOCOL_VERSION,
      projectSlug: 'pet-toy-store',
      side: 'front',
      requestId: '',
      ok: true,
    },
  ])('ignores malformed or unknown messages', (message) => {
    expect(parsePreviewMessage(message)).toBeNull()
  })
})
