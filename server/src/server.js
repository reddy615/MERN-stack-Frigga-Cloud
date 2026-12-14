import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import connectDatabase from './config/database.js'

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
})

const { default: app } = await import('./app.js')
const port = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await connectDatabase()
    app.listen(port, () => {
      console.log(`DevTrack server listening on http://localhost:${port}`)
    })
  } catch (error) {
    console.error('MongoDB connection failed', {
      name: error.name || 'Error',
      code: error.code ?? 'unavailable',
    })
    process.exitCode = 1
  }
}

startServer()
