import User from '../models/User.js'
import { findUserByNormalizedEmail } from '../config/database.js'
import {
  createAccessToken,
  getTokenConfigurationDiagnostics,
} from '../services/tokenService.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function createHttpError(message, statusCode) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function normalizeEmail(email) {
  return email.trim().toLowerCase()
}

function validateRegistration(name, email, password) {
  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    throw createHttpError('Name, email, and password are required', 400)
  }

  if (!name.trim()) {
    throw createHttpError('Name is required', 400)
  }

  const normalizedEmail = normalizeEmail(email)

  if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
    throw createHttpError('A valid email address is required', 400)
  }

  if (password.length < 8) {
    throw createHttpError('Password must be at least 8 characters', 400)
  }

  return normalizedEmail
}

function validateLogin(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw createHttpError('Email and password are required', 400)
  }

  const normalizedEmail = normalizeEmail(email)

  if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
    throw createHttpError('A valid email address is required', 400)
  }

  if (!password) {
    throw createHttpError('Password is required', 400)
  }

  return normalizedEmail
}

function getDuplicateIndexName(error) {
  if (typeof error?.indexName === 'string') {
    return error.indexName
  }

  if (typeof error?.index === 'string') {
    return error.index
  }

  const message = [error?.message, error?.errmsg].find(
    (candidate) => typeof candidate === 'string',
  )
  const match = message?.match(/\bindex:\s+([^\s]+)\s+dup key:/i)

  return match?.[1]
}

function hasOnlyEmailField(fields) {
  const fieldNames = Object.keys(fields ?? {})
  return fieldNames.length === 1 && fieldNames[0] === 'email'
}

function isEmailUniqueIndex(indexName) {
  if (!indexName) {
    return false
  }

  return User.schema.indexes().some(([fields, options]) => {
    if (options.unique !== true || !hasOnlyEmailField(fields)) {
      return false
    }

    const schemaIndexName =
      options.name ??
      Object.entries(fields)
        .map(([field, direction]) => `${field}_${direction}`)
        .join('_')

    return schemaIndexName === indexName
  })
}

function isDuplicateEmailError(error) {
  if (error?.code !== 11000) {
    return false
  }

  if (error.keyPattern && Object.keys(error.keyPattern).length > 0) {
    return hasOnlyEmailField(error.keyPattern)
  }

  if (error.keyValue && Object.keys(error.keyValue).length > 0) {
    return hasOnlyEmailField(error.keyValue)
  }

  return isEmailUniqueIndex(getDuplicateIndexName(error))
}

function getRegistrationDatabaseInfo() {
  return {
    databaseName: User.db.name || 'unavailable',
    collectionName: User.collection.collectionName,
  }
}

async function logDuplicateKeyDiagnostic(
  error,
  normalizedEmail,
  emailExistsBefore,
) {
  let emailExistsAfter = null

  try {
    emailExistsAfter = await findUserByNormalizedEmail(normalizedEmail)
  } catch {
    emailExistsAfter = null
  }

  console.warn('[auth.register] MongoDB duplicate-key error', {
    ...getRegistrationDatabaseInfo(),
    emailExistsBefore,
    emailExistsAfter,
    indexName: getDuplicateIndexName(error) || 'unavailable',
    code: error.code,
  })
}

async function handleUserWriteError(error, normalizedEmail, emailExistsBefore) {
  if (error?.code === 11000) {
    await logDuplicateKeyDiagnostic(error, normalizedEmail, emailExistsBefore)
  }

  if (isDuplicateEmailError(error)) {
    throw createHttpError('An account with this email already exists', 409)
  }

  if (error?.name === 'ValidationError') {
    const message = Object.values(error.errors)[0]?.message
    throw createHttpError(message || 'Invalid user data', 400)
  }

  throw error
}

export async function register(request, response, next) {
  let normalizedEmail
  let emailExistsBefore

  try {
    const { name, email, password } = request.body || {}
    normalizedEmail = validateRegistration(name, email, password)
    emailExistsBefore = await findUserByNormalizedEmail(normalizedEmail)

    console.info('[auth.register] normalized email lookup', {
      ...getRegistrationDatabaseInfo(),
      emailExistsBefore,
    })

    if (emailExistsBefore) {
      throw createHttpError('An account with this email already exists', 409)
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
    })

    response.status(201).json({ user: user.toJSON() })
  } catch (error) {
    try {
      await handleUserWriteError(error, normalizedEmail, emailExistsBefore)
    } catch (handledError) {
      next(handledError)
    }
  }
}

export async function login(request, response, next) {
  let stage = 'validate-input'

  try {
    const { email, password } = request.body || {}
    const normalizedEmail = validateLogin(email, password)

    stage = 'find-user'
    const user = await User.findOne({ email: normalizedEmail }).select('+password')

    if (!user) {
      throw createHttpError('Invalid email or password', 401)
    }

    stage = 'compare-password'
    if (!(await user.comparePassword(password))) {
      throw createHttpError('Invalid email or password', 401)
    }

    stage = 'create-token'
    const token = createAccessToken({
      id: user._id.toString(),
      role: user.role,
    })

    stage = 'serialize-response'
    response.status(200).json({
      token,
      user: user.toJSON(),
    })
  } catch (error) {
    if (!error.statusCode || error.statusCode >= 500) {
      console.error('[auth.login] failed', {
        stage,
        errorName: error.name || 'Error',
        code: error.code ?? 'unavailable',
        databaseName: User.db.name || 'unavailable',
        collectionName: User.collection.collectionName,
        ...(stage === 'create-token' ? getTokenConfigurationDiagnostics() : {}),
      })
    }

    next(error)
  }
}
