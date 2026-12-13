import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import TasksPage from '../pages/TasksPage'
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
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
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
  api.getTasks.mockReset()
  api.createTask.mockReset()
  api.updateTask.mockReset()
  api.deleteTask.mockReset()
})

const project = { _id: 'project-1', name: 'Project One' }
const task = {
  _id: 'task-1',
  title: 'Alpha Task',
  description: 'Description',
  project: 'project-1',
  status: 'todo',
  priority: 'high',
  dueDate: '2030-01-01',
}

describe('Tasks page', () => {
  test('renders project selector and task list', async () => {
    api.getProjects.mockResolvedValue([project])
    api.getTasks.mockResolvedValue([task])
    renderWithRouter(<TasksPage />, { authenticated: true })

    expect(await screen.findByLabelText('Project')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Alpha Task' })).toBeInTheDocument()
  })

  test('creates, edits, and deletes a task', async () => {
    const user = userEvent.setup()
    api.getProjects.mockResolvedValue([project])
    api.getTasks
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([task])
      .mockResolvedValueOnce([{ ...task, title: 'Updated Task' }])
      .mockResolvedValueOnce([])
    api.createTask.mockResolvedValue(task)
    api.updateTask.mockResolvedValue({ ...task, title: 'Updated Task' })
    api.deleteTask.mockResolvedValue({})
    renderWithRouter(<TasksPage />, { authenticated: true })

    await user.click(await screen.findByRole('button', { name: 'Create task' }))
    await user.type(screen.getByLabelText('Task title'), 'Alpha Task')
    await user.click(
      screen.getAllByRole('button', { name: 'Create task', exact: true }).at(-1),
    )

    await waitFor(() => {
      expect(api.createTask).toHaveBeenCalled()
    })

    await screen.findByRole('heading', { name: 'Alpha Task' })
    await user.click(screen.getByText('Actions'))
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.clear(screen.getByLabelText('Task title'))
    await user.type(screen.getByLabelText('Task title'), 'Updated Task')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(api.updateTask).toHaveBeenCalled()
    })

    await screen.findByRole('heading', { name: 'Updated Task' })
    await user.click(screen.getByText('Actions'))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete task' }))

    await waitFor(() => {
      expect(api.deleteTask).toHaveBeenCalledWith('task-1')
    })
  })

  test('supports search and status/priority filters', async () => {
    const user = userEvent.setup()
    api.getProjects.mockResolvedValue([project])
    api.getTasks.mockResolvedValue([task])
    renderWithRouter(<TasksPage />, { authenticated: true })

    await screen.findByRole('heading', { name: 'Alpha Task' })
    await user.type(screen.getByLabelText('Search tasks'), 'Alpha')
    await user.selectOptions(screen.getByLabelText('Status'), 'todo')
    await user.selectOptions(screen.getByLabelText('Priority'), 'high')

    await waitFor(() => {
      expect(api.getTasks).toHaveBeenCalledWith(
        'project-1',
        expect.objectContaining({
          search: 'Alpha',
          status: 'todo',
          priority: 'high',
        }),
      )
    })
  })

  test('renders no-project state', async () => {
    api.getProjects.mockResolvedValueOnce([])
    renderWithRouter(<TasksPage />, { authenticated: true })

    expect(await screen.findByRole('heading', { name: 'Create a project first' })).toBeInTheDocument()
  })

  test('renders no-task state', async () => {
    api.getProjects.mockResolvedValueOnce([project])
    api.getTasks.mockResolvedValueOnce([])
    renderWithRouter(<TasksPage />, { authenticated: true })

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No tasks yet' })).toBeInTheDocument()
    })
  })

  test('renders task API error and retry', async () => {
    const user = userEvent.setup()
    api.getProjects.mockResolvedValueOnce([project])
    api.getTasks.mockRejectedValueOnce({
      response: { data: { error: 'Task API failed' } },
    })
    api.getTasks.mockResolvedValueOnce([task])
    renderWithRouter(<TasksPage />, { authenticated: true })

    expect(await screen.findByRole('heading', { name: 'Tasks unavailable' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { name: 'Alpha Task' })).toBeInTheDocument()
  })
})
