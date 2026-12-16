import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { vi } from 'vitest'
import { ApiError as ProjectApiError } from '@/lib/api/api-error'
import { ErrorCode } from '@/types/error-code'
import { useCreateProject } from './hooks/use-create-project'
import CreateProjectDialog from './CreateProjectDialog'

vi.mock('./hooks/use-create-project', () => ({
  useCreateProject: vi.fn(),
}))

const mutate = vi.fn()

function mockMutation(
  scenario: 'ready' | 'submitting' | 'validation-error' | 'api-error',
) {
  mutate.mockReset()

  if (scenario === 'validation-error') {
    mutate.mockImplementation((_values, options) => {
      options?.onError?.(
        new ProjectApiError({
          code: ErrorCode.VALIDATION_FAILED,
          statusCode: 400,
          message: ['name must be longer than or equal to 1 characters'],
        }),
        _values,
        undefined,
      )
    })
  } else if (scenario === 'api-error') {
    mutate.mockImplementation((_values, options) => {
      options?.onError?.(
        new ProjectApiError({
          code: ErrorCode.CONFLICT,
          statusCode: 409,
          message: 'A project with this name already exists.',
        }),
        _values,
        undefined,
      )
    })
  }

  vi.mocked(useCreateProject).mockReturnValue({
    mutate,
    isPending: scenario === 'submitting',
    isError: scenario === 'validation-error' || scenario === 'api-error',
    error: null,
  } as unknown as ReturnType<typeof useCreateProject>)
}

const meta = {
  title: 'Features/Projects/CreateProjectDialog',
  component: CreateProjectDialog,
  tags: ['autodocs'],
  args: {
    open: true,
    organizationId: 'org-1',
    onClose: fn(),
    onCreated: fn(),
  },
  decorators: [
    (Story, context) => {
      mockMutation(
        (context.parameters.projectFormScenario as
          'ready' | 'submitting' | 'validation-error' | 'api-error') ?? 'ready',
      )
      return <Story />
    },
  ],
} satisfies Meta<typeof CreateProjectDialog>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async () => {
    await expect(
      screen.getByRole('dialog', { name: 'Create project' }),
    ).toBeVisible()
    await expect(
      screen.getByRole('textbox', { name: 'Project name' }),
    ).toHaveValue('')
    await expect(
      screen.getByRole('textbox', { name: 'Description' }),
    ).toHaveValue('')
  },
}

export const ValidationError: Story = {
  parameters: { projectFormScenario: 'validation-error' },
  play: async () => {
    await userEvent.click(
      screen.getByRole('button', { name: 'Create project' }),
    )
    await expect(screen.getByText('Project name is required.')).toBeVisible()
    await expect(mutate).not.toHaveBeenCalled()
  },
}

export const ApiErrorResponse: Story = {
  parameters: { projectFormScenario: 'api-error' },
  play: async () => {
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Project name' }),
      'Website redesign',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Create project' }),
    )
    await expect(
      screen.getByText('A project with this name already exists.'),
    ).toBeVisible()
    await expect(mutate).toHaveBeenCalledOnce()
  },
}

export const Submitting: Story = {
  parameters: { projectFormScenario: 'submitting' },
  play: async () => {
    await expect(
      screen.getByRole('textbox', { name: 'Project name' }),
    ).toBeDisabled()
    await expect(
      screen.getByRole('textbox', { name: 'Description' }),
    ).toBeDisabled()
    await expect(
      screen.getByRole('button', { name: 'Create project' }),
    ).toBeDisabled()
  },
}
