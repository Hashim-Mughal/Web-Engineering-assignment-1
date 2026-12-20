import { timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../errors.js';
import { User } from '../models/User.js';

export const COOKIE_NAME = 'csr_session';

// Reads the login cookie, checks its signature and loads the user.
// The role comes from the database, never from the browser.
export async function requireAuth(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(req.cookies[COOKIE_NAME], config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Not logged in');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Not logged in');
  req.user = { id: user.id, username: user.username, role: user.role };
  req.csrfToken = payload.csrf;
  next();
}

// Use after requireAuth: requireRole('staff') or requireRole(['staff', 'admin'])
export function requireRole(roles, message = 'You do not have permission to do that.') {
  return (req, res, next) => {
    if (![].concat(roles).includes(req.user.role)) throw new HttpError(403, message);
    next();
  };
}

// Every write must repeat the CSRF token in a header, which another website cannot read or send.
export function requireCsrf(req, res, next) {
  const sent = Buffer.from(req.get('X-CSRF-Token') ?? '');
  const expected = Buffer.from(req.csrfToken);
  if (sent.length !== expected.length || !timingSafeEqual(sent, expected)) {
    throw new HttpError(403, 'Invalid CSRF token');
  }
  next();
}
