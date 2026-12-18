import { Outlet, ScrollRestoration } from 'react-router'

/** Opens every new page at the top and restores the position on back/forward. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}
