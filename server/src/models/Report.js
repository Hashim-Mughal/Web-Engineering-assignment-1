import mongoose from 'mongoose';
import { CATEGORIES, SEVERITIES, STATUSES } from '../constants.js';

const { ObjectId } = mongoose.Schema.Types;

// Notes belong to one report and are always read with it, so they are embedded.
const noteSchema = new mongoose.Schema({
  body: { type: String, required: true, minlength: 3, maxlength: 200 },
  author: { type: ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const reportSchema = new mongoose.Schema({
  trackingId: { type: String, required: true, unique: true },      // CSR-1001 etc.
  owner: { type: ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, required: true, enum: CATEGORIES },
  location: { type: String, required: true, minlength: 3, maxlength: 80 },
  incidentDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  severity: { type: String, required: true, enum: SEVERITIES },
  description: { type: String, required: true, minlength: 20, maxlength: 500 },
  status: { type: String, required: true, enum: STATUSES, default: 'New', index: true },
  notes: { type: [noteSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});

export const Report = mongoose.model('Report', reportSchema);
