import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import connectDatabase from './config/database.js'

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
})

const { default: app } = await import('./app.js')
const port = Number(process.env.PORT) || 5000

function redactMongoCredentials(message) {
  return message.replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, 'mongodb://[redacted]@')
}

async function startServer() {
  try {
    await connectDatabase()
    app.listen(port, () => {
      console.log(`DevTrack server listening on http://localhost:${port}`)
    })
  } catch (error) {
    const errorMessage = redactMongoCredentials(error.message || 'Unknown connection error')
    console.error(`MongoDB connection failed (${error.name || 'Error'}): ${errorMessage}`)
    process.exitCode = 1
  }
}

startServer()
