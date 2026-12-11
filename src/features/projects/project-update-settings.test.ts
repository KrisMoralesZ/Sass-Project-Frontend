import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/api-error'
import { ErrorCode } from '@/types/error-code'
import {
  mapProjectUpdateApiError,
  validateProjectUpdateValues,
} from './project-update-settings'

describe('project update settings', () => {
  it('validates name, description, and status', () => {
    expect(
      validateProjectUpdateValues({
        name: ' ',
        description: 'd'.repeat(5001),
        status: 'ACTIVE',
      }),
    ).toEqual({
      name: 'Project name is required.',
      description: 'Description must be 5000 characters or fewer.',
    })
  })

  it('maps forbidden and not-found API errors', () => {
    expect(
      mapProjectUpdateApiError(
        new ApiError({
          code: ErrorCode.FORBIDDEN,
          statusCode: 403,
          message: 'Forbidden',
        }),
      ).formError,
    ).toContain('permission')

    expect(
      mapProjectUpdateApiError(
        new ApiError({
          code: ErrorCode.RESOURCE_NOT_FOUND,
          statusCode: 404,
          message: 'Project not found',
        }),
      ).formError,
    ).toContain('no longer available')
  })
})
