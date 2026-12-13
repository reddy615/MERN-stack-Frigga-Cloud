import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { fileURLToPath } from 'url'
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'
import authRoutes from './routes/authRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import projectRoutes from './routes/projectRoutes.js'
import taskRoutes from './routes/taskRoutes.js'

const app = express()
const clientDistPath = fileURLToPath(new URL('../../client/dist', import.meta.url))
const clientIndexPath = fileURLToPath(
  new URL('../../client/dist/index.html', import.meta.url),
)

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

  response.sendFile(clientIndexPath)
})

app.use(notFound)
app.use(errorHandler)

export default app
