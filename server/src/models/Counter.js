import mongoose from 'mongoose';

// MongoDB has no AUTOINCREMENT, so this small collection hands out the next report number.
const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 },
});

export const Counter = mongoose.model('Counter', counterSchema);

// $inc is atomic, so two students submitting at once never get the same ID.
export async function nextTrackingId() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'report' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return `CSR-${1000 + counter.seq}`;
}
