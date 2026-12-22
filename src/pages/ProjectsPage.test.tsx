import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/api/api-error'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { useListProjects } from '@/features/projects/hooks/use-list-projects'
import { ErrorCode } from '@/types/error-code'
import AppThemeProvider from '@/styles/AppThemeProvider'
import ProjectsPage from './ProjectsPage'

vi.mock('@/features/organizations/hooks/use-active-organization-id', () => ({
  useActiveOrganizationId: vi.fn(),
}))

vi.mock('@/features/projects/hooks/use-list-projects', () => ({
  useListProjects: vi.fn(),
}))

const project = {
  id: 'project-1',
  organizationId: 'org-1',
  name: 'Website redesign',
  description: 'Refresh the public website.',
  ownerId: 'user-1',
  status: 'ACTIVE' as const,
  metadata: {},
  createdAt: '2026-01-15T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
}

const response = {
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

function renderPage() {
  return render(
    <MemoryRouter>
      <AppThemeProvider>
        <ProjectsPage />
      </AppThemeProvider>
    </MemoryRouter>,
  )
}

function mockReadyQuery(overrides = {}) {
  vi.mocked(useActiveOrganizationId).mockReturnValue('org-1')
  vi.mocked(useListProjects).mockReturnValue({
    data: response,
    isPending: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useListProjects>)
}

describe('ProjectsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders project fields and pagination summary', () => {
    mockReadyQuery()

    renderPage()

    expect(screen.getByRole('cell', { name: project.name })).toBeTruthy()
    expect(screen.getByRole('cell', { name: project.description })).toBeTruthy()
    expect(screen.getByRole('cell', { name: 'Active' })).toBeTruthy()
  })

  it('shows loading and empty states', () => {
    vi.mocked(useActiveOrganizationId).mockReturnValue('org-1')
    vi.mocked(useListProjects).mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
    } as unknown as ReturnType<typeof useListProjects>)

    const { rerender } = renderPage()
    expect(screen.getByRole('status').textContent).toContain(
      'Loading projects...',
    )

    mockReadyQuery({ data: { ...response, items: [] } })
    rerender(
      <MemoryRouter>
        <AppThemeProvider>
          <ProjectsPage />
        </AppThemeProvider>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('cell', {
        name: 'No projects in this workspace yet.',
      }),
    ).toBeTruthy()
  })

  it('does not request projects or render workspace data without an active organization', () => {
    vi.mocked(useActiveOrganizationId).mockReturnValue(null)
    vi.mocked(useListProjects).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useListProjects>)

    renderPage()

    expect(useListProjects).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ page: 1 }),
    )
    expect(
      screen.getByText('Select a workspace to view its projects.'),
    ).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('shows a distinct forbidden state and supports retry', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    vi.mocked(useActiveOrganizationId).mockReturnValue('org-1')
    vi.mocked(useListProjects).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      error: new ApiError({
        code: ErrorCode.FORBIDDEN,
        statusCode: 403,
        message: 'Missing project:read permission.',
      }),
      refetch,
    } as unknown as ReturnType<typeof useListProjects>)

    renderPage()

    expect(screen.getByRole('alert').textContent).toContain(
      'You cannot view these projects',
    )
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledOnce()
  })

  it('submits search and resets pagination', async () => {
    const user = userEvent.setup()
    mockReadyQuery({
      data: {
        ...response,
        pagination: {
          ...response.pagination,
          hasNextPage: true,
        },
      },
    })

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Search projects' }),
      '  website  ',
    )
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(useListProjects).toHaveBeenLastCalledWith('org-1', {
      page: 1,
      limit: 20,
      search: 'website',
      status: 'ACTIVE',
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    })
  })

  it('requests archived projects when the status filter changes', async () => {
    const user = userEvent.setup()
    mockReadyQuery()

    renderPage()

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Project status' }),
      'ARCHIVED',
    )

    expect(useListProjects).toHaveBeenLastCalledWith('org-1', {
      page: 1,
      limit: 20,
      search: undefined,
      status: 'ARCHIVED',
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    })
  })
})
