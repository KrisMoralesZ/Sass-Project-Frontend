import { useQuery } from '@tanstack/react-query'
import {
  projectsQueryOptions,
  type ListProjectsQuery,
} from '../api/list-projects'

/** Paginated projects for the active organization; idle without tenant context. */
export const useListProjects = (
  organizationId: string | null,
  query?: ListProjectsQuery,
) =>
  useQuery({
    ...projectsQueryOptions(organizationId ?? '', query),
    retry: false,
  })
