import User from '../models/User.js'
import { createAccessToken } from '../services/tokenService.js'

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

function isDuplicateEmailError(error) {
  return (
    error?.code === 11000 &&
    (Object.hasOwn(error.keyPattern ?? {}, 'email') ||
      Object.hasOwn(error.keyValue ?? {}, 'email'))
  )
}

function handleUserWriteError(error) {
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
  try {
    const { name, email, password } = request.body || {}
    const normalizedEmail = validateRegistration(name, email, password)

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
    })

    response.status(201).json({ user: user.toJSON() })
  } catch (error) {
    try {
      handleUserWriteError(error)
    } catch (handledError) {
      next(handledError)
    }
  }
}

export async function login(request, response, next) {
  try {
    const { email, password } = request.body || {}
    const normalizedEmail = validateLogin(email, password)
    const user = await User.findOne({ email: normalizedEmail }).select('+password')

    if (!user || !(await user.comparePassword(password))) {
      throw createHttpError('Invalid email or password', 401)
    }

    const token = createAccessToken({
      id: user._id.toString(),
      role: user.role,
    })

    response.status(200).json({
      token,
      user: user.toJSON(),
    })
  } catch (error) {
    next(error)
  }
}
