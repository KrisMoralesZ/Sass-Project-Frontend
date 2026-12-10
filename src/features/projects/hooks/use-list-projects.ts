import { useQuery } from '@tanstack/react-query'
import { projectsQueryOptions } from '../api/list-projects'

/** Paginated projects for the active organization; idle without tenant context. */
export const useListProjects = (
  organizationId: string | null,
  query?: Parameters<typeof projectsQueryOptions>[1],
) =>
  useQuery({
    ...projectsQueryOptions(organizationId ?? '', query),
    retry: false,
  })
