import { createBrowserRouter, type RouteObject } from 'react-router'
import { DemoLayout } from './components/DemoLayout'
import { IntroHydrateFallback } from './components/KikiLoader'
import { RootLayout } from './components/RootLayout'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: IntroHydrateFallback,
    children: [
      {
        index: true,
        lazy: async () => {
          const { WriteupPage } = await import('./pages/WriteupPage')
          return { Component: WriteupPage }
        },
      },
      {
        path: 'demo',
        Component: DemoLayout,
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
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

export const router = createBrowserRouter(routes)
