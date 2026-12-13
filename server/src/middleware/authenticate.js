import mongoose from 'mongoose'
import User from '../models/User.js'
import { verifyAccessToken } from '../services/tokenService.js'

function createUnauthorizedError(message) {
  const error = new Error(message)
  error.statusCode = 401
  return error
}

async function authenticate(request, _response, next) {
  const authorization = request.get('authorization')

  if (!authorization) {
    return next(createUnauthorizedError('Authorization token is required'))
  }

  const match = authorization.match(/^Bearer\s+(.+)$/i)

  if (!match) {
    return next(createUnauthorizedError('Authorization token must use Bearer format'))
  }

  try {
    const payload = verifyAccessToken(match[1])

    if (!mongoose.isValidObjectId(payload.id)) {
      return next(createUnauthorizedError('Authorization token is invalid'))
    }

    const user = await User.findById(payload.id)

    if (!user) {
      return next(createUnauthorizedError('User associated with this token was not found'))
    }

    request.user = user.toJSON()
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(createUnauthorizedError('Authorization token has expired'))
    }

    if (error.name === 'JsonWebTokenError') {
      return next(createUnauthorizedError('Authorization token is invalid'))
    }

    next(error)
  }
}

export default authenticate
