function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error)
  }

  const statusCode = error.statusCode || 500
  if (statusCode >= 500) {
    console.error('[http] request failed', {
      name: error.name || 'Error',
      code: error.code ?? 'unavailable',
    })
  }

  const message = statusCode === 500 ? 'Internal server error' : error.message

  response.status(statusCode).json({ error: message })
}

export default errorHandler
