import { type FC, useState } from 'react'
import Button from '@/components/ui/Button'
import Dialog from '@/components/ui/Dialog'
import {
  $DangerHeader,
  $DangerLead,
  $DangerTitle,
  $DangerZone,
  $DialogCopy,
  $DialogError,
} from './DeleteProjectControl.sc'

export interface IDeleteProjectControl {
  projectName: string
  canDelete?: boolean
  isDeleting?: boolean
  error?: unknown
  onDelete?: () => void | Promise<unknown>
}

const DeleteProjectControl: FC<IDeleteProjectControl> = ({
  projectName,
  canDelete = false,
  isDeleting = false,
  error,
  onDelete,
}) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

  if (!canDelete) {
    return null
  }

  const closeConfirm = () => {
    if (!isDeleting) setIsConfirmOpen(false)
  }

  const handleConfirm = async () => {
    try {
      await onDelete?.()
      setIsConfirmOpen(false)
    } catch {
      // Keep the dialog open and show the mutation error below.
    }
  }

  return (
    <$DangerZone>
      <$DangerHeader>
        <$DangerTitle>Delete project</$DangerTitle>
        <$DangerLead>
          Deleting archives this project and removes it from the workspace list.
        </$DangerLead>
      </$DangerHeader>
      <Button
        type="button"
        variant="danger"
        onClick={() => setIsConfirmOpen(true)}
        disabled={isDeleting}
      >
        Delete project
      </Button>

      <Dialog
        open={isConfirmOpen}
        onClose={closeConfirm}
        title={`Delete ${projectName}?`}
        closeOnOverlayClick={!isDeleting}
        closeOnEscape={!isDeleting}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={closeConfirm}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={isDeleting}
              onClick={() => void handleConfirm()}
            >
              Delete project
            </Button>
          </>
        }
      >
        <$DialogCopy>
          <strong>{projectName}</strong> will be archived and no longer appear
          in the active workspace project list.
        </$DialogCopy>
        {error ? (
          <$DialogError role="alert">
            You do not have permission to delete this project, or the project is
            no longer available. Try again or return to the projects list.
          </$DialogError>
        ) : null}
      </Dialog>
    </$DangerZone>
  )
}

export default DeleteProjectControl
