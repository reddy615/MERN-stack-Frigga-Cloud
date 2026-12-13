import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import ProjectsPage from '../pages/ProjectsPage'
import * as api from '../services/api'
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
    AUTH_TOKEN_KEY: 'devtrack_auth_token',
    getProjects: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
    deleteProject: vi.fn(),
  }
})

beforeEach(() => {
  api.default.get.mockResolvedValue({
    data: {
      user: {
        _id: '1',
        name: 'Test User',
        email: 'test@example.com',
        role: 'user',
      },
    },
  })
  api.getProjects.mockReset()
  api.createProject.mockReset()
  api.updateProject.mockReset()
  api.deleteProject.mockReset()
})

const project = {
  _id: 'project-1',
  name: 'Alpha Project',
  description: 'Description',
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

describe('Projects page', () => {
  test('renders projects and validates create form', async () => {
    const user = userEvent.setup()
    api.getProjects.mockResolvedValue([project])
    renderWithRouter(<ProjectsPage />, { authenticated: true })

    expect(await screen.findByRole('heading', { name: 'Alpha Project' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create project' }))
    await user.click(
      screen.getAllByRole('button', { name: 'Create project', exact: true }).at(-1),
    )

    expect(screen.getByText('Project name is required')).toBeInTheDocument()
  })

  test('creates, edits, and deletes a project', async () => {
    const user = userEvent.setup()
    api.getProjects
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([project])
      .mockResolvedValueOnce([{ ...project, name: 'Updated Project' }])
      .mockResolvedValueOnce([])
    api.createProject.mockResolvedValue(project)
    api.updateProject.mockResolvedValue({ ...project, name: 'Updated Project' })
    api.deleteProject.mockResolvedValue({})
    renderWithRouter(<ProjectsPage />, { authenticated: true })

    await user.click(await screen.findByRole('button', { name: 'Create project' }))
    await user.type(screen.getByLabelText('Project name'), 'Alpha Project')
    await user.click(
      screen.getAllByRole('button', { name: 'Create project', exact: true }).at(-1),
    )

    await waitFor(() => {
      expect(api.createProject).toHaveBeenCalled()
    })

    await screen.findByRole('heading', { name: 'Alpha Project' })
    await user.click(screen.getByText('Actions'))
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.clear(screen.getByLabelText('Project name'))
    await user.type(screen.getByLabelText('Project name'), 'Updated Project')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(api.updateProject).toHaveBeenCalled()
    })

    await screen.findByRole('heading', { name: 'Updated Project' })
    await user.click(screen.getByText('Actions'))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete project' }))

    await waitFor(() => {
      expect(api.deleteProject).toHaveBeenCalledWith('project-1')
    })
  })

  test('supports search and status filtering', async () => {
    const user = userEvent.setup()
    api.getProjects.mockResolvedValue([project])
    renderWithRouter(<ProjectsPage />, { authenticated: true })

    await screen.findByRole('heading', { name: 'Alpha Project' })
    await user.type(screen.getByLabelText('Search projects'), 'Alpha')
    await user.selectOptions(screen.getByLabelText('Filter projects by status'), 'active')

    await waitFor(() => {
      expect(api.getProjects).toHaveBeenCalledWith({
        search: 'Alpha',
        status: 'active',
      })
    })
  })

  test('renders empty state and API error retry', async () => {
    const user = userEvent.setup()
    api.getProjects
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce({
        response: { data: { error: 'Project API failed' } },
      })
      .mockResolvedValueOnce([])
    renderWithRouter(<ProjectsPage />, { authenticated: true })

    expect(await screen.findByRole('heading', { name: 'No projects yet' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Search projects'), 'missing')
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Projects unavailable' })).toBeInTheDocument()
    })
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { name: 'No matching projects' })).toBeInTheDocument()
  })
})
