import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { HttpError } from '../errors.js';
import { COOKIE_NAME, requireAuth, requireCsrf } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { text } from '../validation.js';

const SESSION_HOURS = 2;
const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: config.isProduction, path: '/' };

export function authRoutes() {
  const router = Router();

  // Slows down password guessing: 10 failed logins per address every 15 minutes.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => ipKeyGenerator((config.clientIpHeader && req.get(config.clientIpHeader)) || req.ip),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many failed logins. Try again in 15 minutes.' },
  });

  router.post('/login', loginLimiter, async (req, res) => {
    const username = text(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) throw new HttpError(422, 'Please enter your username and password.');

    const user = await User.findOne({ username }).select('+passwordHash');
    const ok = user && await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new HttpError(401, 'Invalid username or password.');   // same message for both cases

    const csrf = randomBytes(32).toString('hex');
    const token = jwt.sign({ sub: user.id, csrf }, config.jwtSecret, { algorithm: 'HS256', expiresIn: `${SESSION_HOURS}h` });
    res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_HOURS * 60 * 60 * 1000 });
    res.json({ user: { username: user.username, role: user.role }, csrfToken: csrf });
  });

  // The React app calls this on page load to find out who is logged in.
  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: { username: req.user.username, role: req.user.role }, csrfToken: req.csrfToken });
  });

  router.post('/logout', requireAuth, requireCsrf, (req, res) => {
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(204).end();
  });

  return router;
}
