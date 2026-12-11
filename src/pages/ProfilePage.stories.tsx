import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { expect, userEvent, waitFor } from 'storybook/test'
import { vi } from 'vitest'
import { ApiError } from '@/lib/api/api-error'
import { ErrorCode } from '@/types/error-code'
import { useAuthSession } from '@/features/auth/useAuthSession'
import { useMyProfile } from '@/features/users/hooks/use-my-profile'
import { useUpdateMyProfile } from '@/features/users/hooks/use-update-my-profile'
import type { UserProfile } from '@/features/users/api/user-api.types'
import ProfilePage from './ProfilePage'

vi.mock('@/features/auth/useAuthSession', () => ({
  useAuthSession: vi.fn(),
}))

vi.mock('@/features/users/hooks/use-my-profile', () => ({
  useMyProfile: vi.fn(),
}))

vi.mock('@/features/users/hooks/use-update-my-profile', () => ({
  useUpdateMyProfile: vi.fn(),
}))

const profile: UserProfile = {
  id: 'profile-1',
  userId: 'user-1',
  email: 'jane@example.com',
  displayName: 'Jane Owner',
  avatarUrl: 'https://cdn.example.com/jane.png',
  preferences: {
    timezone: 'America/New_York',
    locale: 'en',
    theme: 'system',
    notifications: { email: true, inApp: true, marketing: false },
  },
  createdAt: '2026-01-15T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
}

function mockScenario(
  scenario:
    'ready' | 'loading' | 'error' | 'not-found' | 'validation-error' | 'saved',
) {
  vi.mocked(useAuthSession).mockReturnValue({
    user: {
      id: 'user-1',
      email: 'jane@example.com',
      displayName: 'Jane Owner',
      createdAt: '2026-01-15T00:00:00.000Z',
    },
    status: 'authenticated',
    isAuthenticated: true,
    establishSession: vi.fn(),
    syncSessionUserDisplayName: vi.fn(),
    clearSession: vi.fn(),
  })

  vi.mocked(useMyProfile).mockReturnValue(
    (scenario === 'loading'
      ? {
          data: undefined,
          isPending: true,
          isError: false,
          error: null,
          refetch: vi.fn(),
        }
      : scenario === 'error' || scenario === 'not-found'
        ? {
            data: undefined,
            isPending: false,
            isError: true,
            error:
              scenario === 'not-found'
                ? new ApiError({
                    code: ErrorCode.RESOURCE_NOT_FOUND,
                    statusCode: 404,
                    message: 'Profile not found',
                  })
                : new ApiError({
                    code: ErrorCode.UNAUTHORIZED,
                    statusCode: 401,
                    message: 'Unauthorized',
                  }),
            refetch: vi.fn(),
          }
        : {
            data: profile,
            isPending: false,
            isError: false,
            error: null,
            refetch: vi.fn(),
          }) as unknown as ReturnType<typeof useMyProfile>,
  )

  const mutate = vi.fn()
  vi.mocked(useUpdateMyProfile).mockReturnValue({
    mutate,
    isPending: false,
    isError: scenario === 'validation-error',
    error:
      scenario === 'validation-error'
        ? new ApiError({
            code: ErrorCode.VALIDATION_FAILED,
            statusCode: 400,
            message: 'displayName must be 80 characters or fewer',
          })
        : null,
  } as unknown as ReturnType<typeof useUpdateMyProfile>)
}

const meta = {
  title: 'Pages/ProfilePage',
  component: ProfilePage,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, context) => {
      mockScenario(
        (context.parameters.profileScenario as
          | 'ready'
          | 'loading'
          | 'error'
          | 'not-found'
          | 'validation-error'
          | 'saved') ?? 'ready',
      )
      return (
        <MemoryRouter>
          <Story />
        </MemoryRouter>
      )
    },
  ],
} satisfies Meta<typeof ProfilePage>

export default meta

type Story = StoryObj<typeof meta>

export const Ready: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Profile settings' }),
    ).toBeVisible()
    await expect(canvas.getByDisplayValue('Jane Owner')).toBeVisible()
    await expect(canvas.getByDisplayValue('jane@example.com')).toBeVisible()
  },
}

export const Loading: Story = {
  parameters: { profileScenario: 'loading' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Loading profile...')).toBeVisible()
  },
}

export const Error: Story = {
  parameters: { profileScenario: 'error' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Your session expired',
    )
  },
}

export const NotFound: Story = {
  parameters: { profileScenario: 'not-found' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Profile not found',
    )
  },
}

export const ValidationError: Story = {
  parameters: { profileScenario: 'validation-error' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/display name.*120 characters/i),
    ).toBeVisible()
  },
}

export const SaveInteraction: Story = {
  parameters: { profileScenario: 'saved' },
  play: async ({ canvas }) => {
    const displayName = canvas.getByRole('textbox', { name: 'Display name' })
    await userEvent.clear(displayName)
    await userEvent.type(displayName, 'Jane Admin')
    await userEvent.click(canvas.getByRole('button', { name: 'Save profile' }))

    await waitFor(() => {
      expect(canvas.getByRole('button', { name: 'Save profile' })).toBeEnabled()
    })
  },
}
