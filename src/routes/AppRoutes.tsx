import type { FC } from 'react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from '@/components/layout/AppLayout'
import PublicLayout from '@/components/layout/PublicLayout'
import HomePage from '@/pages/HomePage'
import CreateOrganizationPage from '@/pages/CreateOrganizationPage'
import InviteAcceptPage from '@/pages/InviteAcceptPage'
import LoginPage from '@/pages/LoginPage'
import MemberDetailPage from '@/pages/MemberDetailPage'
import MembersPage from '@/pages/MembersPage'
import NotFoundPage from '@/pages/NotFoundPage'
import OrganizationSettingsPage from '@/pages/OrganizationSettingsPage'
import PlaceholderPage from '@/pages/PlaceholderPage'
import ProfilePage from '@/pages/ProfilePage'
import ProjectsPage from '@/pages/ProjectsPage'
import ProjectDetailPage from '@/pages/ProjectDetailPage'
import RequireAuth from './RequireAuth'
import RequireGuest from './RequireGuest'
import RequireOrganization from './RequireOrganization'
import { paths } from './paths'
import RegisterPage from '@/pages/RegisterPage'

/**
 * Top-level route tree: guest shell vs authenticated workspace shell.
 */
const AppRoutes: FC = () => {
  return (
    <Routes>
      <Route element={<RequireGuest />}>
        <Route element={<PublicLayout />}>
          <Route path={paths.login} element={<LoginPage />} />
          <Route path={paths.register} element={<RegisterPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth />}>
        <Route path={paths.inviteAccept} element={<InviteAcceptPage />} />
        <Route element={<AppLayout />}>
          <Route
            path={paths.createOrganization}
            element={<CreateOrganizationPage />}
          />
          <Route path={paths.profile} element={<ProfilePage />} />
          <Route element={<RequireOrganization />}>
            <Route path={paths.home} element={<HomePage />} />
            <Route path={paths.projects} element={<ProjectsPage />} />
            <Route path={paths.projectDetail} element={<ProjectDetailPage />} />
            <Route
              path={paths.projectBoards}
              element={
                <PlaceholderPage
                  title="Project boards"
                  description="Project board views land in Phase 5."
                />
              }
            />
            <Route
              path={paths.boards}
              element={
                <PlaceholderPage
                  title="Boards"
                  description="Board views land in Phase 5."
                />
              }
            />
            <Route path={paths.members} element={<MembersPage />} />
            <Route path={paths.memberDetail} element={<MemberDetailPage />} />
            <Route
              path={paths.settings}
              element={<OrganizationSettingsPage />}
            />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default AppRoutes
