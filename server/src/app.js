import cors from 'cors'
import express from 'express'
import { existsSync } from 'node:fs'
import helmet from 'helmet'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'
import authRoutes from './routes/authRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import projectRoutes from './routes/projectRoutes.js'
import taskRoutes from './routes/taskRoutes.js'

const app = express()
const serverDirectory = dirname(fileURLToPath(import.meta.url))
const clientDistPath = resolve(serverDirectory, '../../client/dist')
const clientIndexPath = resolve(clientDistPath, 'index.html')
const frontendBuildAvailable = existsSync(clientIndexPath)

if (!frontendBuildAvailable) {
  console.error(
    `[DevTrack] Frontend build is missing at "${clientIndexPath}". Run "npm run install:all && npm run build:client" from the repository root before starting the server.`,
  )
}

app.use(helmet())
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  }),
)
app.use(express.json({ limit: '10kb' }))

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/dashboard', dashboardRoutes)

app.use(express.static(clientDistPath))

app.use((request, response, next) => {
  const isApiRequest =
    request.path === '/api' || request.path.startsWith('/api/')

  if (request.method !== 'GET' || isApiRequest) {
    return next()
  }

  if (!frontendBuildAvailable) {
    return response
      .status(503)
      .type('text/plain')
      .send('DevTrack frontend build is unavailable. Check the deployment build logs.')
  }

  response.sendFile(clientIndexPath)
})

app.use(notFound)
app.use(errorHandler)

export default app
