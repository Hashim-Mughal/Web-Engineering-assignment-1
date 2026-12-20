import { Router } from 'express';
import { CATEGORIES, STATUSES } from '../constants.js';
import { Report } from '../models/Report.js';

// { New: 4, 'In review': 2, ... } with 0 for values that have no reports
async function countBy(field, values) {
  const groups = await Report.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]);
  const counts = Object.fromEntries(values.map((v) => [v, 0]));
  for (const g of groups) counts[g._id] = g.count;
  return counts;
}

export const summaryRoutes = Router();

// Public: counts only. No login, and no descriptions, locations or notes.
summaryRoutes.get('/', async (req, res) => {
  const [byStatus, byCategory, total] = await Promise.all([
    countBy('status', STATUSES), countBy('category', CATEGORIES), Report.countDocuments(),
  ]);
  res.json({ byStatus, byCategory, total });
});
