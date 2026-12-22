import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { expect, userEvent, waitFor } from 'storybook/test'
import { vi } from 'vitest'
import { OrganizationRole } from '@/features/organizations/permissions/organization-role'
import { OrganizationPermission } from '@/features/organizations/permissions/organization-permission'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { usePermission } from '@/features/organizations/hooks/use-permission'
import type { Project } from '@/features/projects/api/project-api.types'
import { useProject } from '@/features/projects/hooks/use-project'
import { useUpdateProject } from '@/features/projects/hooks/use-update-project'
import { useDeleteProject } from '@/features/projects/hooks/use-delete-project'
import { ApiError } from '@/lib/api/api-error'
import { ErrorCode } from '@/types/error-code'
import AppThemeProvider from '@/styles/AppThemeProvider'
import ProjectDetailPage from './ProjectDetailPage'

vi.mock('@/features/organizations/hooks/use-active-organization-id', () => ({
  useActiveOrganizationId: vi.fn(),
}))

vi.mock('@/features/organizations/hooks/use-permission', () => ({
  usePermission: vi.fn(),
}))

vi.mock('@/features/projects/hooks/use-project', () => ({
  useProject: vi.fn(),
}))

vi.mock('@/features/projects/hooks/use-update-project', () => ({
  useUpdateProject: vi.fn(),
}))

vi.mock('@/features/projects/hooks/use-delete-project', () => ({
  useDeleteProject: vi.fn(),
}))

const project: Project = {
  id: 'project-1',
  organizationId: 'org-1',
  name: 'Website redesign',
  description: 'Refresh the public website.',
  ownerId: 'user-1',
  status: 'ACTIVE',
  metadata: {},
  createdAt: '2026-01-15T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
}

type Scenario =
  | 'editable'
  | 'loading'
  | 'no-workspace'
  | 'load-error'
  | 'forbidden'
  | 'not-found'
  | 'read-only'
  | 'owner'
  | 'archived'
  | 'save-success'
  | 'save-validation'
  | 'save-forbidden'

const mutation = vi.fn()
const refetch = vi.fn()

function mockScenario(scenario: Scenario) {
  mutation.mockReset()
  refetch.mockReset()
  vi.mocked(useActiveOrganizationId).mockReturnValue(
    scenario === 'no-workspace' ? null : 'org-1',
  )

  const isLoadError =
    scenario === 'load-error' ||
    scenario === 'forbidden' ||
    scenario === 'not-found'
  vi.mocked(useProject).mockReturnValue(
    (scenario === 'loading'
      ? {
          data: undefined,
          isPending: true,
          isError: false,
          error: null,
          refetch,
        }
      : isLoadError
        ? {
            data: undefined,
            isPending: false,
            isError: true,
            error:
              scenario === 'not-found'
                ? new ApiError({
                    code: ErrorCode.RESOURCE_NOT_FOUND,
                    statusCode: 404,
                    message: 'Project not found',
                  })
                : scenario === 'forbidden'
                  ? new ApiError({
                      code: ErrorCode.FORBIDDEN,
                      statusCode: 403,
                      message: 'Missing project:read permission.',
                    })
                  : new Error('Network unavailable'),
            refetch,
          }
        : {
            data:
              scenario === 'archived'
                ? {
                    ...project,
                    description: null,
                    status: 'ARCHIVED' as const,
                  }
                : project,
            isPending: false,
            isError: false,
            error: null,
            refetch,
          }) as unknown as ReturnType<typeof useProject>,
  )

  const role =
    scenario === 'read-only'
      ? OrganizationRole.VIEWER
      : scenario === 'owner'
        ? OrganizationRole.MEMBER
        : OrganizationRole.ADMIN
  vi.mocked(usePermission).mockImplementation((permission) => ({
    isPending: false,
    isError: false,
    error: null,
    role,
    memberUserId: scenario === 'owner' ? project.ownerId : 'user-2',
    allowed:
      role !== OrganizationRole.VIEWER &&
      (permission !== OrganizationPermission.PROJECT_DELETE ||
        role === OrganizationRole.ADMIN ||
        scenario === 'owner'),
  }))

  if (scenario === 'save-success') {
    mutation.mockImplementation((_body, options) => {
      options?.onSuccess?.(project, _body, undefined)
    })
  } else if (scenario === 'save-validation') {
    mutation.mockImplementation((_body, options) => {
      options?.onError?.(
        new ApiError({
          code: ErrorCode.VALIDATION_FAILED,
          statusCode: 400,
          message: ['name must be longer than or equal to 1 characters'],
        }),
        _body,
        undefined,
      )
    })
  } else if (scenario === 'save-forbidden') {
    mutation.mockImplementation((_body, options) => {
      options?.onError?.(
        new ApiError({
          code: ErrorCode.FORBIDDEN,
          statusCode: 403,
          message: 'Missing project:update permission.',
        }),
        _body,
        undefined,
      )
    })
  }

  vi.mocked(useUpdateProject).mockReturnValue({
    mutate: mutation,
    isPending: false,
    isError: scenario === 'save-validation' || scenario === 'save-forbidden',
    error: null,
  } as unknown as ReturnType<typeof useUpdateProject>)

  vi.mocked(useDeleteProject).mockReturnValue({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
    isError: false,
    error: null,
  } as unknown as ReturnType<typeof useDeleteProject>)
}

const meta = {
  title: 'Pages/ProjectDetailPage',
  component: ProjectDetailPage,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, context) => {
      const scenario =
        (context.parameters.projectDetailScenario as Scenario | undefined) ??
        'editable'
      mockScenario(scenario)
      return (
        <MemoryRouter initialEntries={['/projects/project-1']}>
          <AppThemeProvider>
            <Story />
          </AppThemeProvider>
        </MemoryRouter>
      )
    },
  ],
} satisfies Meta<typeof ProjectDetailPage>

export default meta

type Story = StoryObj<typeof meta>

export const Editable: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Project details' }),
    ).toBeVisible()
    await expect(canvas.getByDisplayValue(project.name)).toBeVisible()
    await expect(canvas.getByText(project.id)).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Save changes' }),
    ).toBeDisabled()
  },
}

export const Loading: Story = {
  parameters: { projectDetailScenario: 'loading' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Loading project details...',
    )
  },
}

export const NoWorkspace: Story = {
  parameters: { projectDetailScenario: 'no-workspace' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Select a workspace to inspect a project.'),
    ).toBeVisible()
  },
}

export const LoadError: Story = {
  parameters: { projectDetailScenario: 'load-error' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Project could not be loaded',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(refetch).toHaveBeenCalledOnce())
  },
}

export const NotFound: Story = {
  parameters: { projectDetailScenario: 'not-found' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Project not found',
    )
  },
}

export const Forbidden: Story = {
  parameters: { projectDetailScenario: 'forbidden' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'You cannot view this project',
    )
  },
}

export const ReadOnly: Story = {
  parameters: { projectDetailScenario: 'read-only' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/only its owner or organization admins/i),
    ).toBeVisible()
    await expect(
      canvas.getByRole('textbox', { name: 'Project name' }),
    ).toBeDisabled()
  },
}

export const OwnerCanEdit: Story = {
  parameters: { projectDetailScenario: 'owner' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('textbox', { name: 'Project name' }),
    ).toBeEnabled()
  },
}

export const ArchivedWithoutDescription: Story = {
  parameters: { projectDetailScenario: 'archived' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'This project is archived',
    )
    await expect(canvas.getByRole('combobox', { name: 'Status' })).toHaveValue(
      'ARCHIVED',
    )
    await expect(
      canvas.getByRole('textbox', { name: 'Description' }),
    ).toHaveValue('')
  },
}

export const SaveChanges: Story = {
  parameters: { projectDetailScenario: 'save-success' },
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Project name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'New project name')
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(mutation).toHaveBeenCalledOnce())
    await expect(document.body).toHaveTextContent(
      'Your changes have been saved.',
    )
  },
}

export const ResetChanges: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Project name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Unsaved name')
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }))
    await expect(canvas.getByDisplayValue(project.name)).toBeVisible()
  },
}

export const ClientValidation: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Project name' })
    await userEvent.clear(name)
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }))
    await expect(canvas.getByText('Project name is required.')).toBeVisible()
    await expect(mutation).not.toHaveBeenCalled()
  },
}

export const ApiValidationError: Story = {
  parameters: { projectDetailScenario: 'save-validation' },
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Project name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Updated name')
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }))
    await expect(
      canvas.getByText('Enter a valid project name (1–120 characters).'),
    ).toBeVisible()
  },
}

export const ForbiddenUpdate: Story = {
  parameters: { projectDetailScenario: 'save-forbidden' },
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Project name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Updated name')
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }))
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'You do not have permission to update this project.',
    )
  },
}

export const BackToProjects: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Back to projects' }),
    ).toHaveAttribute('href', '/projects')
  },
}

export const ProjectBoardsLink: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'View project boards' }),
    ).toHaveAttribute('href', '/projects/project-1/boards')
  },
}
