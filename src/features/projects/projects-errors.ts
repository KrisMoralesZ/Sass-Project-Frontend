import { isApiError } from '@/lib/api/api-error'
import { getApiErrorMessage } from '@/lib/api/get-api-error-message'
import { ErrorCode } from '@/types/error-code'

export interface ProjectsLoadError {
  title: string
  message: string
}

/** User-facing copy for `GET /projects` failures. */
export function describeProjectsLoadError(error: unknown): ProjectsLoadError {
  if (!isApiError(error)) {
    return {
      title: 'Projects could not be loaded',
      message: getApiErrorMessage(error),
    }
  }

  switch (error.code) {
    case ErrorCode.TENANT_ORGANIZATION_REQUIRED:
      return {
        title: 'Select a workspace',
        message: 'Choose a workspace in the sidebar to view its projects.',
      }
    case ErrorCode.TENANT_ORGANIZATION_FORBIDDEN:
      return {
        title: 'This workspace is unavailable',
        message:
          'You do not have access to this workspace. Choose another workspace in the sidebar.',
      }
    case ErrorCode.FORBIDDEN:
      return {
        title: 'You cannot view these projects',
        message:
          'You do not have permission to view projects in this workspace. Ask an admin to update your role.',
      }
    case ErrorCode.RESOURCE_NOT_FOUND:
      return {
        title: 'This workspace is no longer available',
        message:
          'It may have been archived or deleted. Switch to another workspace to continue.',
      }
    default:
      return {
        title: 'Projects could not be loaded',
        message: getApiErrorMessage(error),
      }
  }
}

export function describeProjectDetailLoadError(
  error: unknown,
): ProjectsLoadError {
  if (!isApiError(error)) {
    return {
      title: 'Project could not be loaded',
      message: getApiErrorMessage(error),
    }
  }

  switch (error.code) {
    case ErrorCode.TENANT_ORGANIZATION_REQUIRED:
      return {
        title: 'Select a workspace',
        message: 'Choose a workspace to view this project.',
      }
    case ErrorCode.TENANT_ORGANIZATION_FORBIDDEN:
      return {
        title: 'This workspace is unavailable',
        message:
          'You do not have access to this workspace. Choose another workspace.',
      }
    case ErrorCode.RESOURCE_NOT_FOUND:
      return {
        title: 'Project not found',
        message:
          'This project may have been deleted or does not belong to the active workspace.',
      }
    case ErrorCode.FORBIDDEN:
      return {
        title: 'You cannot view this project',
        message:
          'You do not have permission to read projects in this workspace.',
      }
    default:
      return {
        title: 'Project could not be loaded',
        message: getApiErrorMessage(error),
      }
  }
}
