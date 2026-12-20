import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError } from '../errors.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';

export const notificationRoutes = Router();
notificationRoutes.use(requireAuth, requireRole('student', 'Only students receive notifications.'));

// Latest 30 for the logged-in student, plus how many are unread.
notificationRoutes.get('/', async (req, res) => {
  const [rows, unread] = await Promise.all([
    Notification.find({ user: req.user.id }).sort({ createdAt: -1, _id: -1 }).limit(30),
    Notification.countDocuments({ user: req.user.id, read: false }),
  ]);
  res.json({
    notifications: rows.map((n) => ({ id: n.id, message: n.message, read: n.read, at: n.createdAt })),
    unread,
  });
});

notificationRoutes.patch('/read-all', requireCsrf, async (req, res) => {
  await Notification.updateMany({ user: req.user.id, read: false }, { $set: { read: true } });
  res.status(204).end();
});

// The owner is part of the query, so a student cannot touch someone else's notification.
notificationRoutes.patch('/:id/read', requireCsrf, async (req, res) => {
  const { id } = req.params;
  const result = mongoose.isValidObjectId(id)
    && await Notification.updateOne({ _id: id, user: req.user.id }, { $set: { read: true } });
  if (!result || result.matchedCount === 0) throw new HttpError(404, 'Notification not found.');
  res.status(204).end();
});
