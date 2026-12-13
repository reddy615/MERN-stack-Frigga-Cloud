function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error)
  }

  const statusCode = error.statusCode || 500
  const message = statusCode === 500 ? 'Internal server error' : error.message

  response.status(statusCode).json({ error: message })
}

export default errorHandler
