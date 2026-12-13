import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'
import authRoutes from './routes/authRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import projectRoutes from './routes/projectRoutes.js'
import taskRoutes from './routes/taskRoutes.js'

const app = express()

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

app.get('/', (_request, response) => {
  response.status(200).send(`
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>DevTrack API</title>
        <style>
          :root {
            color-scheme: light;
            font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            background: #f5f7fb;
            color: #172033;
          }
          * {
            box-sizing: border-box;
          }
          body {
            margin: 0;
            min-height: 100vh;
            display: grid;
            place-items: center;
            padding: 24px;
            background:
              radial-gradient(circle at top left, rgba(99, 102, 241, 0.18), transparent 34%),
              radial-gradient(circle at bottom right, rgba(16, 185, 129, 0.12), transparent 30%),
              #f5f7fb;
          }
          main {
            width: min(720px, 100%);
            overflow: hidden;
            border: 1px solid #e2e8f0;
            border-radius: 24px;
            background: rgba(255, 255, 255, 0.96);
            box-shadow: 0 24px 70px rgba(15, 23, 42, 0.12);
          }
          .brand {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 22px 28px;
            border-bottom: 1px solid #e2e8f0;
          }
          .brand-mark {
            width: 42px;
            height: 42px;
            display: grid;
            place-items: center;
            border-radius: 12px;
            background: #4f46e5;
            color: #ffffff;
            font-size: 22px;
            font-weight: 800;
          }
          .brand-name {
            font-size: 20px;
            font-weight: 750;
            letter-spacing: -0.02em;
          }
          .content {
            padding: clamp(32px, 7vw, 64px);
          }
          h1 {
            margin: 0;
            font-size: clamp(32px, 7vw, 56px);
            line-height: 1.05;
            letter-spacing: -0.045em;
            color: #0f172a;
          }
          .subtitle {
            margin: 12px 0 0;
            font-size: clamp(17px, 3vw, 21px);
            color: #4f46e5;
            font-weight: 650;
          }
          .status {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            margin-top: 28px;
            padding: 10px 14px;
            border-radius: 999px;
            background: #ecfdf5;
            color: #047857;
            font-size: 14px;
            font-weight: 700;
          }
          .status-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: #10b981;
            box-shadow: 0 0 0 5px rgba(16, 185, 129, 0.14);
          }
          .description {
            max-width: 560px;
            margin: 24px 0 0;
            color: #475569;
            line-height: 1.75;
          }
          .health-link {
            display: inline-flex;
            margin-top: 28px;
            padding: 12px 18px;
            border-radius: 12px;
            background: #4f46e5;
            color: #ffffff;
            font-weight: 700;
            text-decoration: none;
            transition: background 160ms ease, transform 160ms ease;
          }
          .health-link:hover {
            background: #4338ca;
            transform: translateY(-1px);
          }
          .health-link:focus-visible {
            outline: 3px solid rgba(79, 70, 229, 0.35);
            outline-offset: 3px;
          }
          footer {
            padding: 18px 28px;
            border-top: 1px solid #e2e8f0;
            color: #64748b;
            font-size: 13px;
            text-align: center;
          }
          @media (max-width: 540px) {
            body {
              padding: 14px;
            }
            .brand,
            footer {
              padding-inline: 20px;
            }
            .content {
              padding: 30px 22px 36px;
            }
          }
        </style>
      </head>
      <body>
        <main>
          <div class="brand">
            <div class="brand-mark" aria-hidden="true">D</div>
            <div class="brand-name">DevTrack</div>
          </div>
          <section class="content">
            <h1>DevTrack API is Running</h1>
            <p class="subtitle">Developer Task and Issue Management Platform</p>
            <div class="status" role="status">
              <span class="status-dot" aria-hidden="true"></span>
              All Systems Operational
            </div>
            <p class="description">
              This is the DevTrack backend API service for authentication,
              project management, task management, and dashboard statistics.
            </p>
            <a class="health-link" href="/api/health">Check API Health</a>
          </section>
          <footer>Powered by Node.js, Express.js and MongoDB</footer>
        </main>
      </body>
    </html>
  `)
})

app.use(notFound)
app.use(errorHandler)

export default app
