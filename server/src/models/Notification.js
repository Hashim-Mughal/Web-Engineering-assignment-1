import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// Tells a student that staff changed the status of their report.
const notificationSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true, index: true },        // who receives it
  report: { type: ObjectId, ref: 'Report', required: true, index: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export const Notification = mongoose.model('Notification', notificationSchema);
