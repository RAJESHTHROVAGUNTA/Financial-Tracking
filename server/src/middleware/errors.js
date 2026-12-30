import { AppError } from '../utils/AppError.js';

export function notFound(_req, _res, next) {
  next(new AppError(404, 'Resource not found'));
}

// Express recognizes an error handler by its four parameters, so `_next` must stay.
export function errorHandler(error, _req, res, _next) {
  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.message, fields: error.fields });
  }
  // Raised by express.json() for malformed or oversized bodies.
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }
  // Other client mistakes that Express detects, such as a malformed URL.
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: 'The request could not be processed' });
  }
  // Unexpected: log the details on the server and tell the client nothing about them.
  console.error(error);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
