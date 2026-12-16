import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useListOrganizations } from '@/features/organizations/hooks/use-list-organizations'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { useTenantContext } from '@/features/organizations/hooks/use-tenant-context'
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
  { id: 'org-1', name: 'Org One', slug: 'org-one', plan: 'standard', settings: {}, createdAt: '', updatedAt: '' },
  { id: 'org-2', name: 'Org Two', slug: 'org-two', plan: 'standard', settings: {}, createdAt: '', updatedAt: '' },
]

function renderSwitcher() {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <OrganizationSwitcher />
    </QueryClientProvider>,
    { wrapper: ({ children }) => children },
  )
}

describe('OrganizationSwitcher — query invalidation on organization change', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('invalidates organization-scoped queries when switching organizations', async () => {
    const user = userEvent.setup()
    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    vi.mocked(useListOrganizations).mockReturnValue({
      data: { items: organizations, pagination: { page: 1, limit: 20, total: 2, totalPages: 1, hasNextPage: false, hasPreviousPage: false } },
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
      <QueryClientProvider client={queryClient}>
        <OrganizationSwitcher />
      </QueryClientProvider>,
    )

    const select = screen.getByDisplayValue('Org One')
    await user.selectOption(select, 'org-2')

    expect(invalidateSpy).toHaveBeenCalledWith({
      predicate: expect.any(Function),
    })

    const predicate = invalidateSpy.mock.calls[0][0].predicate as (query: any) => boolean
    expect(predicate({ queryKey: ['organizations', 'org-1'] })).toBe(true)
    expect(predicate({ queryKey: ['organizations', 'org-2'] })).toBe(true)
    expect(predicate({ queryKey: ['projects', 'org-1'] })).toBe(true)
    expect(predicate({ queryKey: ['projects', 'org-2', {}] })).toBe(true)
    expect(predicate({ queryKey: ['boards', 'org-1', 'board-1'] })).toBe(true)
    expect(predicate({ queryKey: ['issues', 'org-1'] })).toBe(true)
    expect(predicate({ queryKey: ['members', 'org-1'] })).toBe(true)
    expect(predicate({ queryKey: ['unrelated', 'org-1'] })).toBe(false)
  })

  it('does not invalidate queries when switching to the same organization', async () => {
    const user = userEvent.setup()
    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    vi.mocked(useListOrganizations).mockReturnValue({
      data: { items: organizations, pagination: { page: 1, limit: 20, total: 2, totalPages: 1, hasNextPage: false, hasPreviousPage: false } },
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
      <QueryClientProvider client={queryClient}>
        <OrganizationSwitcher />
      </QueryClientProvider>,
    )

    const select = screen.getByDisplayValue('Org One')
    await user.selectOption(select, 'org-1')

    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
