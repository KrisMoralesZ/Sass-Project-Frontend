import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { expect, userEvent, waitFor } from 'storybook/test'
import { vi } from 'vitest'
import { ApiError } from '@/lib/api/api-error'
import { ErrorCode } from '@/types/error-code'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { useListProjects } from '@/features/projects/hooks/use-list-projects'
import type { Project } from '@/features/projects/api/project-api.types'
import ProjectsPage from './ProjectsPage'

vi.mock('@/features/organizations/hooks/use-active-organization-id', () => ({
  useActiveOrganizationId: vi.fn(),
}))

vi.mock('@/features/projects/hooks/use-list-projects', () => ({
  useListProjects: vi.fn(),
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

const readyResponse = {
  items: [project],
  pagination: {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
}

function mockScenario(
  scenario:
    | 'ready'
    | 'loading'
    | 'empty'
    | 'empty-search'
    | 'no-workspace'
    | 'error'
    | 'forbidden'
    | 'archived',
) {
  vi.mocked(useActiveOrganizationId).mockReturnValue(
    scenario === 'no-workspace' ? null : 'org-1',
  )

  if (scenario === 'loading' || scenario === 'no-workspace') {
    vi.mocked(useListProjects).mockReturnValue({
      data: undefined,
      isPending: scenario === 'loading',
      isError: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useListProjects>)
    return
  }

  if (scenario === 'error' || scenario === 'forbidden') {
    vi.mocked(useListProjects).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      isFetching: false,
      error:
        scenario === 'forbidden'
          ? new ApiError({
              code: ErrorCode.FORBIDDEN,
              statusCode: 403,
              message: 'Missing project:read permission.',
            })
          : new globalThis.Error('Network unavailable'),
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useListProjects>)
    return
  }

  vi.mocked(useListProjects).mockReturnValue({
    data:
      scenario === 'empty' || scenario === 'empty-search'
        ? {
            ...readyResponse,
            items: [],
            pagination: {
              ...readyResponse.pagination,
              total: 0,
              totalPages: 0,
            },
          }
        : scenario === 'archived'
          ? {
              ...readyResponse,
              items: [
                { ...project, description: null, status: 'ARCHIVED' as const },
              ],
            }
          : readyResponse,
    isPending: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useListProjects>)
}

const meta = {
  title: 'Pages/ProjectsPage',
  component: ProjectsPage,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, context) => {
      mockScenario(
        (context.parameters.projectsScenario as
          | 'ready'
          | 'loading'
          | 'empty'
          | 'empty-search'
          | 'no-workspace'
          | 'error'
          | 'forbidden'
          | 'archived') ?? 'ready',
      )
      return (
        <MemoryRouter>
          <Story />
        </MemoryRouter>
      )
    },
  ],
} satisfies Meta<typeof ProjectsPage>

export default meta

type Story = StoryObj<typeof meta>

export const Ready: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Projects' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('cell', { name: 'Website redesign' }),
    ).toBeVisible()
    await expect(canvas.getByRole('cell', { name: 'Active' })).toBeVisible()
  },
}

export const Loading: Story = {
  parameters: { projectsScenario: 'loading' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Loading projects...',
    )
  },
}

export const Empty: Story = {
  parameters: { projectsScenario: 'empty' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('No projects in this workspace yet.'),
    ).toBeVisible()
  },
}

export const EmptySearch: Story = {
  parameters: { projectsScenario: 'empty-search' },
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Search projects' }),
      'missing',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await waitFor(() => {
      expect(canvas.getByText('No projects match your search.')).toBeVisible()
    })
  },
}

export const NoWorkspace: Story = {
  parameters: { projectsScenario: 'no-workspace' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Select a workspace to view its projects.'),
    ).toBeVisible()
  },
}

export const Error: Story = {
  parameters: { projectsScenario: 'error' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Projects could not be loaded',
    )
  },
}

export const Forbidden: Story = {
  parameters: { projectsScenario: 'forbidden' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'You cannot view these projects',
    )
  },
}

export const Archived: Story = {
  parameters: { projectsScenario: 'archived' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('cell', { name: 'Archived' })).toBeVisible()
    await expect(
      canvas.getByRole('cell', { name: 'No description' }),
    ).toBeVisible()
  },
}

export const ArchivedFilter: Story = {
  play: async ({ canvas }) => {
    await userEvent.selectOptions(
      canvas.getByRole('combobox', { name: 'Project status' }),
      'ARCHIVED',
    )
    await expect(
      canvas.getByRole('combobox', { name: 'Project status' }),
    ).toHaveValue('ARCHIVED')
  },
}
