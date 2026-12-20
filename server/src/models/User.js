import mongoose from 'mongoose';
import { ROLES } from '../constants.js';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, maxlength: 50 },
  passwordHash: { type: String, required: true, select: false },   // only loaded when login asks for it
  role: { type: String, required: true, enum: ROLES },
});

export const User = mongoose.model('User', userSchema);
