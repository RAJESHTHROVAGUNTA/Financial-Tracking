import jwt from 'jsonwebtoken';
import { env, isProduction } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const COOKIE_NAME = 'fintrack_token';
const SESSION_SECONDS = 7 * 24 * 60 * 60;

const cookieOptions = {
  httpOnly: true, // JavaScript cannot read it, so an XSS bug cannot steal the session.
  sameSite: 'strict', // Other sites cannot send it, which blocks CSRF.
  secure: isProduction,
  path: '/',
};

export function startSession(res, userId) {
  const token = jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: SESSION_SECONDS,
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_SECONDS * 1000 });
}

export function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

export function requireAuth(req, _res, next) {
  try {
    const payload = jwt.verify(req.cookies[COOKIE_NAME], env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    req.userId = payload.sub;
  } catch {
    throw new AppError(401, 'Please log in to continue');
  }
  next();
}
