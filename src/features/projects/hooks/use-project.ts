import { useQuery } from '@tanstack/react-query'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { projectQueryOptions } from '../api/get-project'

export const useProject = (projectId: string) => {
  const organizationId = useActiveOrganizationId()

  return useQuery({
    ...projectQueryOptions(organizationId ?? '', projectId),
    retry: false,
  })
}
