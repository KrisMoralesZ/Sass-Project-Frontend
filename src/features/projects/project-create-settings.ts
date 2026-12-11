import { isApiError } from '@/lib/api/api-error'
import { getApiErrorMessage } from '@/lib/api/get-api-error-message'
import { ErrorCode } from '@/types/error-code'

export const PROJECT_NAME_MAX_LENGTH = 120
export const PROJECT_DESCRIPTION_MAX_LENGTH = 5000

export interface ProjectCreateValues {
  name: string
  description: string
}

export interface ProjectCreateFieldErrors {
  name?: string
  description?: string
}

export function validateProjectCreateValues(values: ProjectCreateValues) {
  const fieldErrors: ProjectCreateFieldErrors = {}
  const name = values.name.trim()

  if (!name) {
    fieldErrors.name = 'Project name is required.'
  } else if (name.length > PROJECT_NAME_MAX_LENGTH) {
    fieldErrors.name = `Project name must be ${PROJECT_NAME_MAX_LENGTH} characters or fewer.`
  }

  if (values.description.length > PROJECT_DESCRIPTION_MAX_LENGTH) {
    fieldErrors.description = `Description must be ${PROJECT_DESCRIPTION_MAX_LENGTH} characters or fewer.`
  }

  return fieldErrors
}

export function mapProjectCreateApiError(error: unknown): {
  fieldErrors: ProjectCreateFieldErrors
  formError?: string
} {
  if (!isApiError(error)) {
    return { fieldErrors: {}, formError: getApiErrorMessage(error) }
  }

  if (error.code === ErrorCode.FORBIDDEN) {
    return {
      fieldErrors: {},
      formError:
        'You do not have permission to create projects in this workspace.',
    }
  }

  if (
    error.code === ErrorCode.TENANT_ORGANIZATION_REQUIRED ||
    error.code === ErrorCode.TENANT_ORGANIZATION_FORBIDDEN
  ) {
    return {
      fieldErrors: {},
      formError: 'Select an available workspace before creating a project.',
    }
  }

  if (error.code === ErrorCode.CONFLICT) {
    return {
      fieldErrors: { name: getApiErrorMessage(error) },
    }
  }

  if (error.code === ErrorCode.VALIDATION_FAILED) {
    const messages = Array.isArray(error.details)
      ? error.details
      : typeof error.details === 'string'
        ? [error.details]
        : []
    const fieldErrors: ProjectCreateFieldErrors = {}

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
