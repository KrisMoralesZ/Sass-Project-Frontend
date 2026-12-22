import {
  type ChangeEvent,
  type FC,
  type FormEvent,
  useEffect,
  useState,
} from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Button from '@/components/ui/Button'
import FormField from '@/components/ui/FormField'
import Input from '@/components/ui/Input'
import Toast from '@/components/ui/Toast'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { usePermission } from '@/features/organizations/hooks/use-permission'
import { OrganizationPermission } from '@/features/organizations/permissions/organization-permission'
import { OrganizationRole } from '@/features/organizations/permissions/organization-role'
import { useProject } from '@/features/projects/hooks/use-project'
import { useUpdateProject } from '@/features/projects/hooks/use-update-project'
import { useDeleteProject } from '@/features/projects/hooks/use-delete-project'
import DeleteProjectControl from '@/features/projects/DeleteProjectControl'
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  mapProjectUpdateApiError,
  validateProjectUpdateValues,
  type ProjectUpdateFieldErrors,
  type ProjectUpdateValues,
} from '@/features/projects/project-update-settings'
import { describeProjectDetailLoadError } from '@/features/projects/projects-errors'
import { paths } from '@/routes/paths'
import {
  $Actions,
  $ArchivedNotice,
  $BackLink,
  $Card,
  $Form,
  $FormError,
  $Meta,
  $MetaItem,
  $ReadOnlyNotice,
  $Select,
  $TextArea,
} from './ProjectDetailPage.sc'
import {
  $ErrorPanel,
  $ErrorTitle,
  $Eyebrow,
  $Header,
  $Lead,
  $Message,
  $Page,
  $Title,
} from './ProjectsPage.sc'

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    new Date(value),
  )

const ProjectDetailPage: FC = () => {
  const navigate = useNavigate()
  const { projectId = '' } = useParams<{ projectId: string }>()
  const activeOrganizationId = useActiveOrganizationId()
  const projectQuery = useProject(projectId)
  const updateProject = useUpdateProject(activeOrganizationId ?? '', projectId)
  const deleteProject = useDeleteProject(activeOrganizationId ?? '', projectId)
  const projectUpdate = usePermission(OrganizationPermission.PROJECT_UPDATE)
  const projectDelete = usePermission(OrganizationPermission.PROJECT_DELETE)
  const [values, setValues] = useState<ProjectUpdateValues | null>(null)
  const [fieldErrors, setFieldErrors] = useState<ProjectUpdateFieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const [savedToastOpen, setSavedToastOpen] = useState(false)

  useEffect(() => {
    if (projectQuery.data) {
      setValues({
        name: projectQuery.data.name,
        description: projectQuery.data.description ?? '',
        status: projectQuery.data.status,
      })
      setFieldErrors({})
      setFormError(undefined)
    }
  }, [projectQuery.data])

  const header = (
    <$Header>
      <$Eyebrow>Workspace</$Eyebrow>
      <$Title>Project details</$Title>
      <$Lead>View and update this organization project.</$Lead>
    </$Header>
  )

  if (!activeOrganizationId) {
    return (
      <$Page>
        {header}
        <$Message>Select a workspace to inspect a project.</$Message>
      </$Page>
    )
  }

  if (projectQuery.isPending) {
    return (
      <$Page>
        {header}
        <$Message role="status">Loading project details...</$Message>
      </$Page>
    )
  }

  if (projectQuery.isError) {
    const loadError = describeProjectDetailLoadError(projectQuery.error)
    return (
      <$Page>
        {header}
        <$ErrorPanel role="alert">
          <$ErrorTitle>{loadError.title}</$ErrorTitle>
          <$Message>{loadError.message}</$Message>
          <Button type="button" onClick={() => void projectQuery.refetch()}>
            Try again
          </Button>
        </$ErrorPanel>
      </$Page>
    )
  }

  const project = projectQuery.data
  const canUpdate =
    projectUpdate.allowed &&
    (projectUpdate.role === OrganizationRole.OWNER ||
      projectUpdate.role === OrganizationRole.ADMIN ||
      project.ownerId === projectUpdate.memberUserId)

  if (!values) {
    return null
  }

  const updateField =
    (field: keyof ProjectUpdateValues) =>
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      const value = event.target.value as ProjectUpdateValues[typeof field]
      setValues((current) =>
        current
          ? ({ ...current, [field]: value } as ProjectUpdateValues)
          : current,
      )
      setFieldErrors((current) => {
        if (!current[field]) return current
        const next = { ...current }
        delete next[field]
        return next
      })
      setFormError(undefined)
    }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canUpdate) return

    const nextErrors = validateProjectUpdateValues(values)
    setFieldErrors(nextErrors)
    setFormError(undefined)
    if (Object.keys(nextErrors).length > 0) return

    updateProject.mutate(
      {
        name: values.name.trim(),
        description: values.description.trim()
          ? values.description.trim()
          : null,
        status: values.status,
      },
      {
        onSuccess: () => setSavedToastOpen(true),
        onError: (error) => {
          const view = mapProjectUpdateApiError(error)
          setFieldErrors(view.fieldErrors)
          setFormError(view.formError)
        },
      },
    )
  }

  const dirty =
    values.name.trim() !== project.name ||
    values.description !== (project.description ?? '') ||
    values.status !== project.status

  return (
    <$Page>
      {header}
      <$Card>
        {project.status === 'ARCHIVED' ? (
          <$ArchivedNotice role="status">
            This project is archived. It is hidden from the default project
            list; restore it to return it to active project workflows.
          </$ArchivedNotice>
        ) : null}
        <$Meta>
          <$MetaItem>
            <dt>Project ID</dt>
            <dd>{project.id}</dd>
          </$MetaItem>
          <$MetaItem>
            <dt>Owner ID</dt>
            <dd>{project.ownerId}</dd>
          </$MetaItem>
          <$MetaItem>
            <dt>Created</dt>
            <dd>{formatDate(project.createdAt)}</dd>
          </$MetaItem>
          <$MetaItem>
            <dt>Updated</dt>
            <dd>{formatDate(project.updatedAt)}</dd>
          </$MetaItem>
        </$Meta>
        <$BackLink
          to={paths.projectBoards.replace(':projectId', project.id)}
        >
          View project boards
        </$BackLink>
      </$Card>

      <$Card>
        {!canUpdate ? (
          <$ReadOnlyNotice>
            You can view this project, but only its owner or organization admins
            and owners can update it.
          </$ReadOnlyNotice>
        ) : null}
        <$Form onSubmit={handleSubmit} noValidate>
          <FormField
            label="Project name"
            htmlFor="project-detail-name"
            required
            error={fieldErrors.name}
          >
            <Input
              id="project-detail-name"
              value={values.name}
              onChange={updateField('name')}
              maxLength={PROJECT_NAME_MAX_LENGTH}
              disabled={!canUpdate || updateProject.isPending}
              fullWidth
            />
          </FormField>
          <FormField
            label="Description"
            htmlFor="project-detail-description"
            hint="Optional"
            error={fieldErrors.description}
          >
            <$TextArea
              id="project-detail-description"
              value={values.description}
              onChange={updateField('description')}
              maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
              disabled={!canUpdate || updateProject.isPending}
            />
          </FormField>
          <FormField
            label="Status"
            htmlFor="project-detail-status"
            error={fieldErrors.status}
          >
            <$Select
              id="project-detail-status"
              value={values.status}
              onChange={updateField('status')}
              disabled={!canUpdate || updateProject.isPending}
            >
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </$Select>
          </FormField>
          {formError ? <$FormError role="alert">{formError}</$FormError> : null}
          <$Actions>
            <Button
              type="button"
              variant="ghost"
              disabled={updateProject.isPending}
              onClick={() => {
                setValues({
                  name: project.name,
                  description: project.description ?? '',
                  status: project.status,
                })
                setFieldErrors({})
                setFormError(undefined)
              }}
            >
              Reset
            </Button>
            <Button
              type="submit"
              loading={updateProject.isPending}
              disabled={!canUpdate || !dirty}
            >
              Save changes
            </Button>
          </$Actions>
        </$Form>
      </$Card>

      <DeleteProjectControl
        projectName={project.name}
        canDelete={projectDelete.allowed}
        isDeleting={deleteProject.isPending}
        error={
          deleteProject.isError
            ? deleteProject.error
            : projectDelete.isError
              ? projectDelete.error
              : undefined
        }
        onDelete={async () => {
          await deleteProject.mutateAsync()
          await navigate(paths.projects, { replace: true })
        }}
      />

      <$BackLink to={paths.projects}>Back to projects</$BackLink>
      <Toast
        open={savedToastOpen}
        onClose={() => setSavedToastOpen(false)}
        title="Project updated"
        variant="success"
      >
        Your changes have been saved.
      </Toast>
    </$Page>
  )
}

export default ProjectDetailPage
