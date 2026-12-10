import { isApiError } from '@/lib/api/api-error'
import { getApiErrorMessage } from '@/lib/api/get-api-error-message'
import { ErrorCode } from '@/types/error-code'
import type { ProjectStatus } from './api/project-api.types'

export const PROJECT_NAME_MAX_LENGTH = 120
export const PROJECT_DESCRIPTION_MAX_LENGTH = 5000

export interface ProjectUpdateValues {
  name: string
  description: string
  status: ProjectStatus
}

export type ProjectUpdateField = keyof ProjectUpdateValues
export type ProjectUpdateFieldErrors = Partial<Record<ProjectUpdateField, string>>

export function validateProjectUpdateValues(values: ProjectUpdateValues) {
  const errors: ProjectUpdateFieldErrors = {}
  const name = values.name.trim()

  if (!name) {
    errors.name = 'Project name is required.'
  } else if (name.length > PROJECT_NAME_MAX_LENGTH) {
    errors.name = `Project name must be ${PROJECT_NAME_MAX_LENGTH} characters or fewer.`
  }

  if (values.description.length > PROJECT_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be ${PROJECT_DESCRIPTION_MAX_LENGTH} characters or fewer.`
  }

  if (values.status !== 'ACTIVE' && values.status !== 'ARCHIVED') {
    errors.status = 'Choose a valid project status.'
  }

  return errors
}

export function mapProjectUpdateApiError(error: unknown): {
  fieldErrors: ProjectUpdateFieldErrors
  formError?: string
} {
  if (!isApiError(error)) {
    return { fieldErrors: {}, formError: getApiErrorMessage(error) }
  }

  if (error.code === ErrorCode.FORBIDDEN) {
    return {
      fieldErrors: {},
      formError:
        'You do not have permission to update this project. Project owners and organization admins can make changes.',
    }
  }

  if (
    error.code === ErrorCode.TENANT_ORGANIZATION_REQUIRED ||
    error.code === ErrorCode.TENANT_ORGANIZATION_FORBIDDEN
  ) {
    return {
      fieldErrors: {},
      formError: 'Select an available workspace before updating this project.',
    }
  }

  if (error.code === ErrorCode.RESOURCE_NOT_FOUND) {
    return {
      fieldErrors: {},
      formError:
        'This project is no longer available in the active workspace.',
    }
  }

  if (error.code === ErrorCode.CONFLICT) {
    return { fieldErrors: { name: getApiErrorMessage(error) } }
  }

  if (error.code === ErrorCode.VALIDATION_FAILED) {
    const messages = Array.isArray(error.details)
      ? error.details
      : typeof error.details === 'string'
        ? [error.details]
        : []
    const fieldErrors: ProjectUpdateFieldErrors = {}

    for (const message of messages) {
      const normalized = message.toLowerCase()
      if (normalized.includes('name') && !fieldErrors.name) {
        fieldErrors.name = 'Enter a valid project name (1–120 characters).'
      } else if (
        normalized.includes('description') &&
        !fieldErrors.description
      ) {
        fieldErrors.description =
          'Description must be 5000 characters or fewer.'
      } else if (normalized.includes('status') && !fieldErrors.status) {
        fieldErrors.status = 'Choose ACTIVE or ARCHIVED.'
      }
    }

    return {
      fieldErrors,
      formError:
        Object.keys(fieldErrors).length === 0
          ? getApiErrorMessage(error)
          : undefined,
    }
  }

  return { fieldErrors: {}, formError: getApiErrorMessage(error) }
}
