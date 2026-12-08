import {
  type ChangeEvent,
  type FC,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import Button from '@/components/ui/Button'
import Dialog from '@/components/ui/Dialog'
import FormField from '@/components/ui/FormField'
import Input from '@/components/ui/Input'
import type { Project } from './api/project-api.types'
import { useCreateProject } from './hooks/use-create-project'
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  mapProjectCreateApiError,
  validateProjectCreateValues,
  type ProjectCreateFieldErrors,
  type ProjectCreateValues,
} from './project-create-settings'
import { $Form, $FormError, $TextArea } from './CreateProjectDialog.sc'

export interface ICreateProjectDialog {
  open: boolean
  onClose: () => void
  organizationId: string
  onCreated?: (project: Project) => void
}

const INITIAL_VALUES: ProjectCreateValues = { name: '', description: '' }

const CreateProjectDialog: FC<ICreateProjectDialog> = ({
  open,
  onClose,
  organizationId,
  onCreated,
}) => {
  const createMutation = useCreateProject(organizationId)
  const [values, setValues] = useState(INITIAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState<ProjectCreateFieldErrors>({})
  const [formError, setFormError] = useState<string>()
  const wasOpen = useRef(open)

  useEffect(() => {
    if (open && !wasOpen.current) {
      setValues(INITIAL_VALUES)
      setFieldErrors({})
      setFormError(undefined)
    }
    wasOpen.current = open
  }, [open])

  const updateField =
    (field: keyof ProjectCreateValues) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value
      setValues((current) => ({ ...current, [field]: value }))
      setFieldErrors((current) => {
        if (!current[field]) return current
        const next = { ...current }
        delete next[field]
        return next
      })
      setFormError(undefined)
    }

  const handleCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateProjectCreateValues(values)
    setFieldErrors(nextErrors)
    setFormError(undefined)
    if (Object.keys(nextErrors).length > 0) return

    createMutation.mutate(
      {
        name: values.name.trim(),
        description: values.description.trim() || undefined,
      },
      {
        onSuccess: (project) => {
          onCreated?.(project)
          onClose()
        },
        onError: (error) => {
          const view = mapProjectCreateApiError(error)
          setFieldErrors(view.fieldErrors)
          setFormError(view.formError)
        },
      },
    )
  }

  const isSubmitting = createMutation.isPending

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Create project"
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-project-form"
            loading={isSubmitting}
          >
            Create project
          </Button>
        </>
      }
    >
      <$Form id="create-project-form" onSubmit={handleCreate} noValidate>
        <FormField
          label="Project name"
          htmlFor="project-name"
          required
          error={fieldErrors.name}
        >
          <Input
            id="project-name"
            value={values.name}
            onChange={updateField('name')}
            placeholder="Website redesign"
            maxLength={PROJECT_NAME_MAX_LENGTH}
            disabled={isSubmitting}
            fullWidth
          />
        </FormField>
        <FormField
          label="Description"
          htmlFor="project-description"
          hint="Optional"
          error={fieldErrors.description}
        >
          <$TextArea
            id="project-description"
            value={values.description}
            onChange={updateField('description')}
            placeholder="What is this project for?"
            maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
            disabled={isSubmitting}
          />
        </FormField>
        {formError ? <$FormError role="alert">{formError}</$FormError> : null}
      </$Form>
    </Dialog>
  )
}

export default CreateProjectDialog
