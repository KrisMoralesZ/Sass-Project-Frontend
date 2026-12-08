import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/api-error'
import { ErrorCode } from '@/types/error-code'
import { describeProjectsLoadError } from './projects-errors'

function apiError(code: ErrorCode, message: string, statusCode = 403) {
  return new ApiError({ code, message, statusCode })
}

describe('describeProjectsLoadError', () => {
  it('distinguishes missing tenant context from unavailable workspace', () => {
    expect(
      describeProjectsLoadError(
        apiError(
          ErrorCode.TENANT_ORGANIZATION_REQUIRED,
          'Organization context is required.',
          400,
        ),
      ),
    ).toEqual({
      title: 'Select a workspace',
      message: 'Choose a workspace in the sidebar to view its projects.',
    })

    expect(
      describeProjectsLoadError(
        apiError(
          ErrorCode.TENANT_ORGANIZATION_FORBIDDEN,
          'You do not have access to this organization.',
        ),
      ).title,
    ).toBe('This workspace is unavailable')
  })

  it('explains forbidden project access and falls back to API error messaging', () => {
    expect(
      describeProjectsLoadError(
        apiError(ErrorCode.FORBIDDEN, 'Missing project:read permission.'),
      ).title,
    ).toBe('You cannot view these projects')

    expect(
      describeProjectsLoadError(new Error('Network down')),
    ).toEqual({
      title: 'Projects could not be loaded',
      message: 'Network down',
    })
  })
})
