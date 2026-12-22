export const paths = {
  home: '/',
  login: '/login',
  register: '/register',
  profile: '/profile',
  members: '/members',
  memberDetail: '/members/:userId',
  inviteAccept: '/invites/accept',
  settings: '/settings',
  projects: '/projects',
  projectDetail: '/projects/:projectId',
  projectBoards: '/projects/:projectId/boards',
  boards: '/boards',
  createOrganization: '/organizations/new',
} as const

export type AppPath = (typeof paths)[keyof typeof paths]
