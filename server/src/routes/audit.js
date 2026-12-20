import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AuditLog } from '../models/AuditLog.js';

export const auditRoutes = Router();

// Latest 50 actions, for staff and admins.
auditRoutes.get('/', requireAuth, requireRole(['staff', 'admin']), async (req, res) => {
  const rows = await AuditLog.find().sort({ createdAt: -1, _id: -1 }).limit(50).populate('user', 'username');
  res.json({
    audit: rows.map((a) => ({ id: a.id, at: a.createdAt, user: a.user?.username ?? 'unknown', role: a.role, action: a.action })),
  });
});
