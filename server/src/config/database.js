import mongoose from 'mongoose'
import User from '../models/User.js'

function isUniqueEmailIndex(index) {
  const fields = Object.entries(index.key ?? {})

  return (
    index.unique === true &&
    fields.length === 1 &&
    fields[0][0] === 'email' &&
    fields[0][1] === 1
  )
}

function getEmailUniqueIndexDiagnostics(indexes) {
  return indexes.filter(isUniqueEmailIndex).map((index) => ({
    name: index.name,
    key: index.key,
    unique: index.unique,
    collation: index.collation ?? null,
  }))
}

export async function findUserByNormalizedEmail(
  normalizedEmail,
  collection = User.collection,
) {
  const indexes = await collection.indexes()
  const emailIndex = indexes.find(isUniqueEmailIndex)
  const options = { projection: { _id: 1 } }

  if (emailIndex?.collation) {
    options.collation = emailIndex.collation
  }

  return Boolean(await collection.findOne({ email: normalizedEmail }, options))
}

export async function getUserDatabaseDiagnostics(normalizedEmail) {
  const connection = User.db
  const connected = connection.readyState === 1
  const diagnostics = {
    connected,
    databaseName: connection.name || 'unavailable',
    collectionName: User.collection.collectionName,
    emailUniqueIndexExists: null,
  }

  if (!connected) {
    if (normalizedEmail !== undefined) {
      diagnostics.emailExists = null
    }

    return diagnostics
  }

  try {
    const indexes = await User.collection.indexes()
    const emailIndexes = getEmailUniqueIndexDiagnostics(indexes)
    diagnostics.emailUniqueIndexExists = emailIndexes.length > 0
    diagnostics.emailUniqueIndexes = emailIndexes
  } catch (error) {
    console.error('[database] User index inspection failed', {
      name: error.name || 'Error',
      code: error.code ?? 'unavailable',
    })
  }

  if (normalizedEmail !== undefined) {
    diagnostics.emailExists = await findUserByNormalizedEmail(normalizedEmail)
  }

  return diagnostics
}

async function connectDatabase() {
  await mongoose.connect(process.env.MONGO_URI)
  if (User.db !== mongoose.connection || User.collection.conn !== User.db) {
    throw new Error('User model is not bound to the active MongoDB connection')
  }

  const diagnostics = await getUserDatabaseDiagnostics()
  console.info('[database] MongoDB connection diagnostics', diagnostics)
}

export default connectDatabase
