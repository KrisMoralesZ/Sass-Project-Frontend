import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/api-error'
import { ErrorCode } from '@/types/error-code'
import {
  mapProjectCreateApiError,
  validateProjectCreateValues,
} from './project-create-settings'

describe('project creation settings', () => {
  it('requires a name and enforces field lengths', () => {
    expect(validateProjectCreateValues({ name: ' ', description: '' })).toEqual(
      {
        name: 'Project name is required.',
      },
    )

    expect(
      validateProjectCreateValues({
        name: 'x'.repeat(121),
        description: 'd'.repeat(5001),
      }),
    ).toHaveProperty('name')
  })

  it('accepts valid values and maps tenant and validation failures', () => {
    expect(
      validateProjectCreateValues({
        name: 'Website redesign',
        description: 'Refresh the public website.',
      }),
    ).toEqual({})

    expect(
      mapProjectCreateApiError(
        new ApiError({
          code: ErrorCode.TENANT_ORGANIZATION_REQUIRED,
          statusCode: 400,
          message: 'Organization is required',
        }),
      ).formError,
    ).toContain('workspace')

    expect(
      mapProjectCreateApiError(
        new ApiError({
          code: ErrorCode.VALIDATION_FAILED,
          statusCode: 400,
          message: 'name must be longer than or equal to 1 characters',
        }),
      ).fieldErrors.name,
    ).toContain('valid project name')
  })

  it('maps forbidden and conflict failures', () => {
    expect(
      mapProjectCreateApiError(
        new ApiError({
          code: ErrorCode.FORBIDDEN,
          statusCode: 403,
          message: 'Forbidden',
        }),
      ).formError,
    ).toContain('permission')

    expect(
      mapProjectCreateApiError(
        new ApiError({
          code: ErrorCode.CONFLICT,
          statusCode: 409,
          message: 'A project with this name already exists.',
        }),
      ).fieldErrors.name,
    ).toContain('already exists')
  })
})
