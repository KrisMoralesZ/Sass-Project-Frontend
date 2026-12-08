import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createProject } from '../api/create-project'
import { projectsQueryKey } from '../api/list-projects'

export const useCreateProject = (organizationId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: projectsQueryKey(organizationId),
        })
      }
    },
  })
}
