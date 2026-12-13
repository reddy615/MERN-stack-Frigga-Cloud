import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import DashboardPage from '../pages/DashboardPage'
import api, * as apiExports from '../services/api'
import { renderWithRouter } from './testUtils'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
  AUTH_TOKEN_KEY: 'devtrack_auth_token',
  getDashboardStats: vi.fn(),
  getApiErrorMessage: (error, fallback) =>
    error.response?.data?.error || fallback,
}))

beforeEach(() => {
  apiExports.getDashboardStats.mockReset()
  api.get.mockResolvedValue({
    data: {
      user: {
        _id: '1',
        name: 'Test User',
        email: 'test@example.com',
        role: 'user',
      },
    },
  })
})

const stats = {
  projects: {
    totalProjects: 3,
    activeProjects: 1,
    completedProjects: 1,
    archivedProjects: 1,
  },
  tasks: {
    totalTasks: 4,
    todoTasks: 1,
    inProgressTasks: 1,
    completedTasks: 2,
    lowPriorityTasks: 1,
    mediumPriorityTasks: 2,
    highPriorityTasks: 1,
    overdueTasks: 1,
    dueSoonTasks: 1,
  },
}

describe('Dashboard page', () => {
  test('renders statistics from the API', async () => {
    apiExports.getDashboardStats.mockResolvedValue(stats)
    renderWithRouter(<DashboardPage />, { authenticated: true })

    expect(await screen.findByText('Total projects')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('Total tasks')).toBeInTheDocument()
    expect(screen.getByText('1 overdue task')).toBeInTheDocument()
  })

  test('renders loading and empty states', async () => {
    apiExports.getDashboardStats.mockResolvedValue({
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
    renderWithRouter(<DashboardPage />, { authenticated: true })

    expect(screen.getByLabelText('Loading dashboard')).toBeInTheDocument()
    expect(await screen.findByText('Your workspace is ready')).toBeInTheDocument()
  })

  test('renders API error and retries', async () => {
    const user = userEvent.setup()
    apiExports.getDashboardStats
      .mockRejectedValueOnce({
        response: { data: { error: 'Dashboard failed' } },
      })
      .mockResolvedValueOnce(stats)
    renderWithRouter(<DashboardPage />, { authenticated: true })

    expect(await screen.findByRole('alert')).toHaveTextContent('Dashboard failed')
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(screen.getByText('Total projects')).toBeInTheDocument()
    })
  })
})
