// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, it, vi } from 'vitest'
import { RouteErrorPage } from '../src/pages/RouteErrorPage'
import { routes } from '../src/router'
import { id, response, row, setupTestEnv } from './testUtils'

const { request, client } = setupTestEnv()

it('resolves /, /demo, /demo/profile, /demo/members/:memberId, and * using the production route config', async () => {
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') {
      const n = Number(body.p_member_id.slice(-2))
      return response([row(n, n === 1 ? 'Rodger' : 'Oliver')])
    }
    return response([])
  })

  const writeupRouter = createMemoryRouter(routes, { initialEntries: ['/'] })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={writeupRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Hey guys!')).toBeTruthy()
  expect(screen.getByText('So, this is what I built.')).toBeTruthy()

  cleanup()
  const homeRouter = createMemoryRouter(routes, { initialEntries: ['/demo'] })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={homeRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('AB123')).toBeTruthy()

  cleanup()
  const profileRouter = createMemoryRouter(routes, { initialEntries: ['/demo/profile'] })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={profileRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Your profile')).toBeTruthy()

  cleanup()
  const memberRouter = createMemoryRouter(routes, { initialEntries: [`/demo/members/${id(3)}`] })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={memberRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Oliver Test')).toBeTruthy()

  cleanup()
  const notFoundRouter = createMemoryRouter(routes, { initialEntries: ['/unknown-page'] })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={notFoundRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Page not found')).toBeTruthy()
})

it('renders RouteErrorPage for runtime errors vs 404 responses', async () => {
  const Boom = () => {
    throw new Error('Chunk load failed')
  }
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const badRouter = createMemoryRouter(
    [{ path: '/', ErrorBoundary: RouteErrorPage, Component: Boom }],
    { initialEntries: ['/'] },
  )
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={badRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Something went wrong')).toBeTruthy()
  expect(screen.queryByText('Page not found')).toBeNull()

  cleanup()
  request.mockImplementation(async () => response([row(1, 'Rodger')]))
  const notFoundRouter = createMemoryRouter(
    [
      {
        path: '/',
        ErrorBoundary: RouteErrorPage,
        loader: () => {
          throw new Response('Not Found', { status: 404 })
        },
        HydrateFallback: () => null,
        Component: () => null,
      },
    ],
    { initialEntries: ['/'] },
  )
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={notFoundRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Page not found')).toBeTruthy()
  expect(screen.queryByText('Something went wrong')).toBeNull()
  errorSpy.mockRestore()
})
