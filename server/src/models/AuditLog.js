import mongoose from 'mongoose';
import { ROLES } from '../constants.js';

const auditSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, required: true, enum: ROLES },
  action: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

export const AuditLog = mongoose.model('AuditLog', auditSchema);

export function writeAudit(user, action) {
  return AuditLog.create({ user: user.id, role: user.role, action });
}
