import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { HttpError } from '../errors.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { writeAudit } from '../models/AuditLog.js';
import { User } from '../models/User.js';
import { validateAccount } from '../validation.js';

export const userRoutes = Router();
userRoutes.use(requireAuth, requireRole('admin'));   // every route in this file is for admins

const formatUser = (user) => ({ username: user.username, role: user.role });

userRoutes.get('/', async (req, res) => {
  const users = await User.find().sort({ role: 1, username: 1 });
  res.json({ users: users.map(formatUser) });
});

// Creates a student or staff account.
userRoutes.post('/', requireCsrf, async (req, res) => {
  const { username, password, role } = validateAccount(req.body);
  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = await User.create({ username, role, passwordHash });
  } catch (err) {
    if (err.code !== 11000) throw err;   // 11000: the unique index found the same username
    throw new HttpError(409, 'This username is already taken.', { username: 'This username is already taken.' });
  }
  await writeAudit(req.user, `Account ${username} created (${role})`);
  res.status(201).json({ user: formatUser(user) });
});
