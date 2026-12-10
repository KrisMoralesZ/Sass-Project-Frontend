import { useMutation, useQueryClient } from '@tanstack/react-query'
import { projectQueryKey } from '../api/get-project'
import { projectsQueryKey } from '../api/list-projects'
import { updateProject } from '../api/update-project'
import type { UpdateProjectRequest } from '../api/project-api.types'

export const useUpdateProject = (
  organizationId: string,
  projectId: string,
) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: UpdateProjectRequest) =>
      updateProject(projectId, body),
    onSuccess: (project) => {
      queryClient.setQueryData(
        projectQueryKey(organizationId, projectId),
        project,
      )
      void queryClient.invalidateQueries({
        queryKey: projectsQueryKey(organizationId),
      })
    },
  })
}
