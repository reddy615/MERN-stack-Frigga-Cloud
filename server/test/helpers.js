import request from 'supertest'
import app from '../src/app.js'

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` }
}

export async function registerUser({
  name = 'Test User',
  email,
  password = 'Test-Password-123',
  role,
}) {
  return request(app)
    .post('/api/auth/register')
    .send({ name, email, password, role })
}

export async function loginUser({ email, password = 'Test-Password-123' }) {
  return request(app)
    .post('/api/auth/login')
    .send({ email, password })
}

export async function createProject(token, project) {
  return request(app)
    .post('/api/projects')
    .set(authHeader(token))
    .send(project)
}

export async function createTask(token, projectId, task) {
  return request(app)
    .post(`/api/projects/${projectId}/tasks`)
    .set(authHeader(token))
    .send(task)
}

export async function createAuthenticatedUser(email) {
  const registration = await registerUser({ email })
  const login = await loginUser({ email })

  return {
    registration,
    login,
    token: login.body.token,
    user: registration.body.user,
  }
}
