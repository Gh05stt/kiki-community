// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { WriteupPage } from '../src/pages/WriteupPage'
import { setupTestEnv } from './testUtils'

const { mount } = setupTestEnv()

it('renders every writeup section with its heading', () => {
  mount(<WriteupPage />, ['/'])

  expect(screen.getByRole('heading', { level: 1, name: 'Hey guys!' })).toBeTruthy()
  expect(screen.getByText('So, this is what I built.')).toBeTruthy()
  expect(screen.getByText('How I built it')).toBeTruthy()
  expect(screen.getByText('What if James has vouched for 1,000 people?')).toBeTruthy()
  for (const name of ['Limitations', 'One more thing', 'Anyways, have a look.']) {
    expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
  }
})

it('links the section nav to anchors and the demo to /demo', () => {
  mount(<WriteupPage />, ['/'])

  expect(screen.getByRole('link', { name: 'Pagination' }).getAttribute('href')).toBe('#pagination')
  expect(screen.getByRole('link', { name: /live app/i }).getAttribute('href')).toBe('/demo')
  expect(screen.getByRole('link', { name: /see the demo/i }).getAttribute('href')).toBe('/demo')
  expect(screen.getByRole('link', { name: /open the demo/i }).getAttribute('href')).toBe('/demo')
  expect(screen.queryByRole('button', { name: /video demo/i })).toBeNull()
})

it('has no leftover TODO placeholders', () => {
  mount(<WriteupPage />, ['/'])

  expect(screen.queryByText(/TO ?DO/)).toBeNull()
})

it('only links the nav to sections that exist', () => {
  const { container } = mount(<WriteupPage />, ['/'])

  const nav = screen.getByRole('navigation', { name: 'Article sections' })
  for (const link of nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    expect(container.querySelector(link.getAttribute('href')!)).not.toBeNull()
  }
})

it('lists the three tables and the five Supabase functions', () => {
  mount(<WriteupPage />, ['/'])

  const tables = screen.getByRole('region', { name: 'What each table does' })
  for (const name of ['users', 'vouches', 'reviews']) {
    expect(tables.textContent).toContain(name)
  }

  const functions = screen.getByRole('region', { name: 'Supabase functions' })
  for (const name of [
    'get_member_profile',
    'get_voucher_members',
    'get_vouched_members',
    'get_member_reviews',
    'get_vouch_path',
  ]) {
    expect(functions.textContent).toContain(name)
  }
})
