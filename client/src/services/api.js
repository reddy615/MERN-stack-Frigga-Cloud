import axios from 'axios'

export const AUTH_TOKEN_KEY = 'devtrack_auth_token'

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api'),
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(AUTH_TOKEN_KEY)
    }

    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error, fallback = 'Something went wrong') {
  return error.response?.data?.error || error.message || fallback
}

export async function getHealth() {
  const response = await api.get('/health')
  return response.data
}

export async function getDashboardStats() {
  const response = await api.get('/dashboard/stats')
  return response.data.stats
}

export async function getProjects({ search = '', status = '' } = {}) {
  const response = await api.get('/projects', {
    params: {
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
    },
  })
  return response.data.projects
}

export async function createProject(project) {
  const response = await api.post('/projects', project)
  return response.data.project
}

export async function updateProject(projectId, project) {
  const response = await api.put(`/projects/${projectId}`, project)
  return response.data.project
}

export async function deleteProject(projectId) {
  const response = await api.delete(`/projects/${projectId}`)
  return response.data
}

export async function getTasks(projectId, { search = '', status = '', priority = '' } = {}) {
  const response = await api.get(`/projects/${projectId}/tasks`, {
    params: {
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
    },
  })
  return response.data.tasks
}

export async function createTask(projectId, task) {
  const response = await api.post(`/projects/${projectId}/tasks`, task)
  return response.data.task
}

export async function updateTask(taskId, task) {
  const response = await api.put(`/tasks/${taskId}`, task)
  return response.data.task
}

export async function deleteTask(taskId) {
  const response = await api.delete(`/tasks/${taskId}`)
  return response.data
}

export default api
