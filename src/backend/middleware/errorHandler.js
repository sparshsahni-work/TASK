export function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'Route not found.' });
}

export function errorHandler(error, _req, res, _next) {
  const status = error.statusCode || (error.name === 'ValidationError' ? 400 : 500);
  // Do not log transcript bodies or raw evidence. Keep logs limited to safe error metadata.
  console.error(`[api-error] status=${status} name=${error.name || 'Error'} message=${status >= 500 ? 'Internal server error' : error.message}`);
  res.status(status).json({ message: status >= 500 ? 'Internal server error.' : error.message });
}
