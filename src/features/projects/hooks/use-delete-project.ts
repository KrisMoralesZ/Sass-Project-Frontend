import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteProject } from '../api/delete-project'
import { projectQueryKey } from '../api/get-project'
import { projectsQueryKey } from '../api/list-projects'

export const useDeleteProject = (organizationId: string, projectId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => deleteProject(projectId),
    onSuccess: () => {
      queryClient.removeQueries({
        queryKey: projectQueryKey(organizationId, projectId),
      })
      void queryClient.invalidateQueries({
        queryKey: projectsQueryKey(organizationId),
      })
    },
  })
}
