import { createBrowserRouter } from 'react-router'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'

export const router = createBrowserRouter([
  {
    path: '/',
    ErrorBoundary: RouteErrorPage,
    children: [
      {
        index: true,
        lazy: async () => {
          const { CommunityPage } = await import('./pages/CommunityPage')
          return { Component: CommunityPage }
        },
      },
      {
        path: 'members/:memberId',
        lazy: async () => {
          const { MemberProfilePage } = await import('./pages/MemberProfilePage')
          return { Component: MemberProfilePage }
        },
      },
      {
        path: 'profile',
        lazy: async () => {
          const { ProfilePage } = await import('./pages/ProfilePage')
          return { Component: ProfilePage }
        },
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
