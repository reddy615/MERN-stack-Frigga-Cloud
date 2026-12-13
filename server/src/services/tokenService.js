import jwt from 'jsonwebtoken'

function getJwtSecret() {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    const error = new Error('JWT_SECRET is not configured')
    error.statusCode = 500
    throw error
  }

  return secret
}

function getJwtExpiresIn() {
  const expiresIn = process.env.JWT_EXPIRES_IN

  if (!expiresIn) {
    const error = new Error('JWT_EXPIRES_IN is not configured')
    error.statusCode = 500
    throw error
  }

  return expiresIn
}

export function createAccessToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: getJwtExpiresIn(),
  })
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret())
}
