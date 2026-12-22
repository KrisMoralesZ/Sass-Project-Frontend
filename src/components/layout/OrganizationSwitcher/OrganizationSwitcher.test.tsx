import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  QueryClient,
  QueryClientProvider,
  type Query,
} from '@tanstack/react-query'
import { useListOrganizations } from '@/features/organizations/hooks/use-list-organizations'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { useTenantContext } from '@/features/organizations/hooks/use-tenant-context'
import AppThemeProvider from '@/styles/AppThemeProvider'
import OrganizationSwitcher from './index'

vi.mock('@/features/organizations/hooks/use-list-organizations', () => ({
  useListOrganizations: vi.fn(),
}))

vi.mock('@/features/organizations/hooks/use-active-organization-id', () => ({
  useActiveOrganizationId: vi.fn(),
}))

vi.mock('@/features/organizations/hooks/use-tenant-context', () => ({
  useTenantContext: vi.fn(),
}))

vi.mock('@/features/organizations/active-organization-storage', () => ({
  setActiveOrganizationId: vi.fn(),
}))

const organizations = [
  {
    id: 'org-1',
    name: 'Org One',
    slug: 'org-one',
    plan: 'standard',
    settings: {},
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'org-2',
    name: 'Org Two',
    slug: 'org-two',
    plan: 'standard',
    settings: {},
    createdAt: '',
    updatedAt: '',
  },
]

const makeQuery = (queryKey: Query['queryKey']) =>
  ({ queryKey }) as unknown as Query

describe('OrganizationSwitcher — query invalidation on organization change', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('invalidates organization-scoped queries when switching organizations', async () => {
    const user = userEvent.setup()
    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    vi.mocked(useListOrganizations).mockReturnValue({
      data: {
        items: organizations,
        pagination: {
          page: 1,
          limit: 20,
          total: 2,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      },
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useListOrganizations>)

    vi.mocked(useActiveOrganizationId).mockReturnValue('org-1')
    vi.mocked(useTenantContext).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useTenantContext>)

    render(
      <AppThemeProvider>
        <QueryClientProvider client={queryClient}>
          <OrganizationSwitcher />
        </QueryClientProvider>
      </AppThemeProvider>,
    )

    const select = screen.getByDisplayValue('Org One')
    await user.selectOptions(select, 'org-2')

    expect(invalidateSpy).toHaveBeenCalledWith({
      predicate: expect.any(Function),
    })

    const invalidationOptions = invalidateSpy.mock.calls[0]?.[0]
    const predicate = invalidationOptions?.predicate as
      ((query: Query) => boolean) | undefined

    if (!predicate) {
      throw new Error('Expected invalidateQueries to include a predicate')
    }
    expect(predicate(makeQuery(['organizations', 'org-1']))).toBe(true)
    expect(predicate(makeQuery(['organizations', 'org-2']))).toBe(true)
    expect(predicate(makeQuery(['projects', 'org-1']))).toBe(true)
    expect(predicate(makeQuery(['projects', 'org-2', {}]))).toBe(true)
    expect(predicate(makeQuery(['projects', 'org-1', 'project-1']))).toBe(true)
    expect(predicate(makeQuery(['boards', 'org-1', 'board-1']))).toBe(true)
    expect(predicate(makeQuery(['issues', 'org-1']))).toBe(true)
    expect(predicate(makeQuery(['members', 'org-1']))).toBe(true)
    expect(predicate(makeQuery(['unrelated', 'org-1']))).toBe(false)
  })

  it('does not invalidate queries when switching to the same organization', async () => {
    const user = userEvent.setup()
    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    vi.mocked(useListOrganizations).mockReturnValue({
      data: {
        items: organizations,
        pagination: {
          page: 1,
          limit: 20,
          total: 2,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      },
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useListOrganizations>)

    vi.mocked(useActiveOrganizationId).mockReturnValue('org-1')
    vi.mocked(useTenantContext).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useTenantContext>)

    render(
      <AppThemeProvider>
        <QueryClientProvider client={queryClient}>
          <OrganizationSwitcher />
        </QueryClientProvider>
      </AppThemeProvider>,
    )

    const select = screen.getByDisplayValue('Org One')
    await user.selectOptions(select, 'org-1')

    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
