import { type FC, type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '@/components/ui/Button'
import FormField from '@/components/ui/FormField'
import Toast from '@/components/ui/Toast'
import Input from '@/components/ui/Input'
import Table, {
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import { useActiveOrganizationId } from '@/features/organizations/hooks/use-active-organization-id'
import { useListProjects } from '@/features/projects/hooks/use-list-projects'
import type {
  Project,
  ProjectStatus,
} from '@/features/projects/api/project-api.types'
import { describeProjectsLoadError } from '@/features/projects/projects-errors'
import CreateProjectDialog from '@/features/projects/CreateProjectDialog'
import { paths } from '@/routes/paths'
import {
  $ErrorPanel,
  $ErrorTitle,
  $Eyebrow,
  $Header,
  $Lead,
  $Message,
  $Page,
  $Pagination,
  $PaginationActions,
  $PaginationSummary,
  $SearchField,
  $SearchForm,
  $StatusSelect,
  $Title,
  $Toolbar,
  $ToolbarActions,
} from './ProjectsPage.sc'

const PAGE_SIZE = 20

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(new Date(value))

const getProjectStatusLabel = (status: Project['status']) =>
  status === 'ACTIVE' ? 'Active' : 'Archived'

const ProjectsPage: FC = () => {
  const activeOrganizationId = useActiveOrganizationId()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ProjectStatus>('ACTIVE')
  const [page, setPage] = useState(1)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [createdProjectName, setCreatedProjectName] = useState<string>()
  const projectsQuery = useListProjects(activeOrganizationId, {
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
    status,
    sortBy: 'createdAt',
    sortOrder: 'DESC',
  })
  const loadError = projectsQuery.isError
    ? describeProjectsLoadError(projectsQuery.error)
    : undefined

  const header = (
    <$Header>
      <$Eyebrow>Workspace</$Eyebrow>
      <$Title>Projects</$Title>
      <$Lead>Projects available in the active workspace.</$Lead>
    </$Header>
  )

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSearch(searchInput.trim())
    setPage(1)
  }

  if (!activeOrganizationId) {
    return (
      <$Page>
        {header}
        <$Message>Select a workspace to view its projects.</$Message>
      </$Page>
    )
  }

  return (
    <$Page>
      {header}
      <$Toolbar>
        <$SearchForm onSubmit={handleSearchSubmit} role="search">
          <$SearchField>
            <FormField label="Search projects" htmlFor="project-search">
              <Input
                id="project-search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Project name or description"
                fullWidth
              />
            </FormField>
          </$SearchField>
          <FormField label="Project status" htmlFor="project-status">
            <$StatusSelect
              id="project-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as ProjectStatus)
                setPage(1)
              }}
            >
              <option value="ACTIVE">Active projects</option>
              <option value="ARCHIVED">Archived projects</option>
            </$StatusSelect>
          </FormField>
          <Button type="submit">Search</Button>
        </$SearchForm>
        <$ToolbarActions>
          <Button type="button" onClick={() => setIsCreateDialogOpen(true)}>
            Create project
          </Button>
        </$ToolbarActions>
      </$Toolbar>

      {projectsQuery.isPending ? (
        <$Message role="status">Loading projects...</$Message>
      ) : projectsQuery.isError ? (
        <$ErrorPanel role="alert">
          <$ErrorTitle>{loadError?.title}</$ErrorTitle>
          <$Message>{loadError?.message}</$Message>
          <Button type="button" onClick={() => void projectsQuery.refetch()}>
            Try again
          </Button>
        </$ErrorPanel>
      ) : (
        <>
          <Table>
            <TableCaption>Workspace projects</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projectsQuery.data.items.length === 0 ? (
                <TableEmpty colSpan={4}>
                  {search
                    ? 'No projects match your search.'
                    : 'No projects in this workspace yet.'}
                </TableEmpty>
              ) : (
                projectsQuery.data.items.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell>
                      <Link
                        to={paths.projectDetail.replace(
                          ':projectId',
                          project.id,
                        )}
                      >
                        {project.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {project.description || 'No description'}
                    </TableCell>
                    <TableCell>
                      {getProjectStatusLabel(project.status)}
                    </TableCell>
                    <TableCell>{formatDate(project.updatedAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <$Pagination
            aria-label="Projects pagination"
            aria-busy={projectsQuery.isFetching}
          >
            <$PaginationSummary>
              Page {projectsQuery.data.pagination.page} of{' '}
              {projectsQuery.data.pagination.totalPages} (
              {projectsQuery.data.pagination.total}{' '}
              {projectsQuery.data.pagination.total === 1
                ? 'project'
                : 'projects'}
              )
            </$PaginationSummary>
            <$PaginationActions>
              <Button
                type="button"
                variant="secondary"
                disabled={!projectsQuery.data.pagination.hasPreviousPage}
                onClick={() => setPage((currentPage) => currentPage - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={!projectsQuery.data.pagination.hasNextPage}
                onClick={() => setPage((currentPage) => currentPage + 1)}
              >
                Next
              </Button>
            </$PaginationActions>
          </$Pagination>
        </>
      )}
      {isCreateDialogOpen ? (
        <CreateProjectDialog
          open
          onClose={() => setIsCreateDialogOpen(false)}
          organizationId={activeOrganizationId ?? ''}
          onCreated={(project) => setCreatedProjectName(project.name)}
        />
      ) : null}
      <Toast
        open={Boolean(createdProjectName)}
        onClose={() => setCreatedProjectName(undefined)}
        title="Project created"
        variant="success"
      >
        {createdProjectName}
      </Toast>
    </$Page>
  )
}

export default ProjectsPage
