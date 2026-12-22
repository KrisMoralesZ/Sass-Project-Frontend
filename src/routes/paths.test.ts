import { describe, expect, it } from 'vitest'
import { paths, type AppPath } from './paths'

describe('paths', () => {
  it('exposes stable app route constants', () => {
    expect(paths).toEqual({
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
    })
  })

  it('types AppPath as the union of path values', () => {
    const loginPath: AppPath = paths.login
    const homePath: AppPath = paths.home

    expect(loginPath).toBe('/login')
    expect(homePath).toBe('/')
  })
})
