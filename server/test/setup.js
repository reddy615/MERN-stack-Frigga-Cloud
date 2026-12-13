import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { after, before } from 'node:test'
import { fileURLToPath } from 'url'

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
  quiet: true,
})

function getDatabaseName(uri) {
  const match = uri.match(/mongodb(?:\+srv)?:\/\/[^/?]+\/([^?]+)/)
  return match ? decodeURIComponent(match[1]) : ''
}

const testDatabaseUri = process.env.TEST_MONGO_URI

if (!testDatabaseUri) {
  throw new Error('TEST_MONGO_URI is required for backend tests')
}

const testDatabaseName = getDatabaseName(testDatabaseUri)

if (!testDatabaseName.toLowerCase().includes('test')) {
  throw new Error('TEST_MONGO_URI must point to a dedicated test database')
}

if (testDatabaseUri === process.env.MONGO_URI) {
  throw new Error('TEST_MONGO_URI must differ from MONGO_URI')
}

process.env.MONGO_URI = testDatabaseUri

before(async () => {
  await mongoose.connect(testDatabaseUri)
})

after(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
