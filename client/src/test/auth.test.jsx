import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import App from '../App'
import api, { getDashboardStats } from '../services/api'
import { renderWithRouter } from './testUtils'

vi.mock('../services/api', async () => {
  const actual = await vi.importActual('../services/api')
  return {
    ...actual,
    default: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
    getDashboardStats: vi.fn(),
  }
})

beforeEach(() => {
  api.get.mockReset()
  api.post.mockReset()
  getDashboardStats.mockReset()
  getDashboardStats.mockResolvedValue({
    projects: {
      totalProjects: 0,
      activeProjects: 0,
      completedProjects: 0,
      archivedProjects: 0,
    },
    tasks: {
      totalTasks: 0,
      todoTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
      lowPriorityTasks: 0,
      mediumPriorityTasks: 0,
      highPriorityTasks: 0,
      overdueTasks: 0,
      dueSoonTasks: 0,
    },
  })
})

describe('Authentication UI', () => {
  test('redirects unauthenticated users from the root route to login', async () => {
    renderWithRouter(<App />)

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  test('redirects authenticated users from the root route to the dashboard', async () => {
    api.get.mockResolvedValue({
      data: {
        user: { _id: '1', name: 'Test User', email: 'test@example.com', role: 'user' },
      },
    })
    renderWithRouter(<App />, { authenticated: true })

    expect(
      await screen.findByRole('heading', { name: 'Welcome back, Test User' }),
    ).toBeInTheDocument()
  })

  test('renders login form with accessible labels', () => {
    renderWithRouter(<App />, { route: '/login' })

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  test('renders registration form and validates required fields', async () => {
    const user = userEvent.setup()
    renderWithRouter(<App />, { route: '/register' })

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument()
  })

  test('validates password confirmation', async () => {
    const user = userEvent.setup()
    renderWithRouter(<App />, { route: '/register' })

    await user.type(screen.getByLabelText('Name'), 'Test User')
    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'different')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
  })

  test('logs in successfully and stores a token', async () => {
    const user = userEvent.setup()
    api.post.mockResolvedValue({
      data: {
        token: 'valid-token',
        user: { _id: '1', name: 'Test User', email: 'test@example.com', role: 'user' },
      },
    })
    renderWithRouter(<App />, { route: '/login' })

    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(localStorage.getItem('devtrack_auth_token')).toBe('valid-token')
    })
  })

  test('shows failed login error', async () => {
    const user = userEvent.setup()
    api.post.mockRejectedValue({
      response: { data: { error: 'Invalid email or password' } },
    })
    renderWithRouter(<App />, { route: '/login' })

    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })

  test('registers successfully', async () => {
    const user = userEvent.setup()
    api.post.mockResolvedValue({
      data: { user: { _id: '1', name: 'Test User', email: 'test@example.com' } },
    })
    renderWithRouter(<App />, { route: '/register' })

    await user.type(screen.getByLabelText('Name'), 'Test User')
    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/register', {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      })
    })
  })

  test('shows unrelated registration API errors without converting them to email conflicts', async () => {
    const user = userEvent.setup()
    api.post.mockRejectedValue({
      response: { data: { error: 'Internal server error' } },
    })
    renderWithRouter(<App />, { route: '/register' })

    await user.type(screen.getByLabelText('Name'), 'Test User')
    await user.type(screen.getByLabelText('Email'), 'new@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error')
    expect(screen.queryByText('An account with this email already exists')).not.toBeInTheDocument()
  })

  test('redirects unauthenticated protected routes to login', async () => {
    api.get.mockResolvedValue({ data: { user: null } })
    renderWithRouter(<App />, { route: '/dashboard' })

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  test('redirects authenticated users away from public-only routes', async () => {
    api.get.mockResolvedValue({
      data: {
        user: { _id: '1', name: 'Test User', email: 'test@example.com', role: 'user' },
      },
    })
    getDashboardStats.mockResolvedValue({
      projects: {
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        archivedProjects: 0,
      },
      tasks: {
        totalTasks: 0,
        todoTasks: 0,
        inProgressTasks: 0,
        completedTasks: 0,
        lowPriorityTasks: 0,
        mediumPriorityTasks: 0,
        highPriorityTasks: 0,
        overdueTasks: 0,
        dueSoonTasks: 0,
      },
    })
    renderWithRouter(<App />, { route: '/login', authenticated: true })

    expect(await screen.findByRole('heading', { name: 'Welcome back, Test User' })).toBeInTheDocument()
  })

  test('clears an invalid stored token', async () => {
    api.get.mockRejectedValue({
      response: { status: 401, data: { error: 'Invalid token' } },
    })
    renderWithRouter(<App />, { route: '/dashboard', authenticated: true })

    await waitFor(() => {
      expect(localStorage.getItem('devtrack_auth_token')).toBeNull()
    })
  })
})
