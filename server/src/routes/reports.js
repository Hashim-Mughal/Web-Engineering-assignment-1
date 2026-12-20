import { Router } from 'express';
import { CATEGORIES, SEVERITIES, STATUSES, TRANSITIONS, WAITING_DAYS } from '../constants.js';
import { HttpError } from '../errors.js';
import { requireAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { writeAudit } from '../models/AuditLog.js';
import { nextTrackingId } from '../models/Counter.js';
import { Notification } from '../models/Notification.js';
import { Report } from '../models/Report.js';
import { text, validateReport, validateTrackingId } from '../validation.js';

const studentOnly = requireRole('student', 'Only students can create, change or withdraw reports.');
const staffOnly = requireRole('staff');
const DAY = 24 * 60 * 60 * 1000;

// Days since a report was submitted, if it is still New after WAITING_DAYS. Otherwise null.
function waitingDays(report) {
  const days = Math.floor((Date.now() - report.createdAt) / DAY);
  return report.status === 'New' && days >= WAITING_DAYS ? days : null;
}

// What the browser receives. Staff notes and the reporter's name are added for staff only.
function formatReport(report, user) {
  const out = {
    trackingId: report.trackingId,
    category: report.category,
    location: report.location,
    date: report.incidentDate,
    severity: report.severity,
    description: report.description,
    status: report.status,
    createdAt: report.createdAt,
    editable: report.status === 'New',
  };
  if (user.role === 'staff') {
    out.waitingDays = waitingDays(report);
    out.reporter = report.owner?.username ?? 'unknown';
    out.notes = report.notes.map((n) => ({ text: n.body, by: n.author?.username ?? 'unknown', at: n.createdAt }));
  }
  return out;
}

// Adds the usernames that formatReport needs for staff.
function withNames(query, user) {
  return user.role === 'staff' ? query.populate('owner', 'username').populate('notes.author', 'username') : query;
}

// Finds one report. A student only finds their own: the owner is part of the query,
// so someone else's report looks exactly like one that does not exist.
async function findReport(req) {
  const filter = { trackingId: validateTrackingId(req.params.trackingId) };
  if (req.user.role !== 'staff') filter.owner = req.user.id;
  const report = await withNames(Report.findOne(filter), req.user);
  if (!report) throw new HttpError(404, `No report found for ${filter.trackingId}.`);
  return report;
}

// Turns the staff filter bar into a MongoDB filter. Unknown values are rejected.
function staffFilter(query) {
  const filter = {};
  const search = text(query.q);
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');   // search as plain text
    filter.$or = [{ trackingId: pattern }, { location: pattern }, { description: pattern }];
  }
  for (const [field, allowed] of Object.entries({ category: CATEGORIES, status: STATUSES, severity: SEVERITIES })) {
    const value = query[field];
    if (value === undefined || value === '') continue;
    if (!allowed.includes(value)) throw new HttpError(422, `Invalid ${field} filter.`);
    filter[field] = value;
  }
  if (query.waiting) {   // $and keeps the chosen status filter as well
    filter.$and = [{ status: 'New' }, { createdAt: { $lte: new Date(Date.now() - WAITING_DAYS * DAY) } }];
  }
  return filter;
}

export const reportRoutes = Router();
reportRoutes.use(requireAuth, requireRole(['student', 'staff'], 'Admins manage accounts and cannot open reports.'));

// ---------- Read ----------
reportRoutes.get('/', async (req, res) => {
  if (req.user.role === 'student') {
    const mine = await Report.find({ owner: req.user.id }).sort({ _id: -1 });
    return res.json({ reports: mine.map((r) => formatReport(r, req.user)), total: mine.length });
  }

  const sort = req.query.sort || 'severity';
  if (!['severity', 'newest'].includes(sort)) throw new HttpError(422, 'Invalid sort option.');
  const [found, total] = await Promise.all([
    withNames(Report.find(staffFilter(req.query)).sort({ _id: sort === 'newest' ? -1 : 1 }), req.user),
    Report.countDocuments(),
  ]);
  if (sort === 'severity') {
    found.sort((a, b) => SEVERITIES.indexOf(b.severity) - SEVERITIES.indexOf(a.severity));   // High first
  }
  res.json({ reports: found.map((r) => formatReport(r, req.user)), total });
});

reportRoutes.get('/:trackingId', async (req, res) => {
  res.json({ report: formatReport(await findReport(req), req.user) });
});

// ---------- Student writes ----------
reportRoutes.post('/', requireCsrf, studentOnly, async (req, res) => {
  const values = validateReport(req.body);
  const report = await Report.create({ ...values, trackingId: await nextTrackingId(), owner: req.user.id });
  await writeAudit(req.user, `Report ${report.trackingId} submitted (${report.category}, ${report.severity})`);
  res.status(201).location(`/api/reports/${report.trackingId}`).json({ report: formatReport(report, req.user) });
});

reportRoutes.put('/:trackingId', requireCsrf, studentOnly, async (req, res) => {
  const values = validateReport(req.body);
  const existing = await findReport(req);
  // status: 'New' is checked again inside the update, in case staff started reviewing a moment ago
  const report = await Report.findOneAndUpdate(
    { _id: existing._id, owner: req.user.id, status: 'New' }, { $set: values }, { returnDocument: 'after', runValidators: true });
  if (!report) throw new HttpError(409, 'Staff have already started reviewing this report, so it can no longer be changed.');
  await writeAudit(req.user, `Report ${report.trackingId} edited by reporter`);
  res.json({ report: formatReport(report, req.user) });
});

reportRoutes.delete('/:trackingId', requireCsrf, studentOnly, async (req, res) => {
  const existing = await findReport(req);
  const deleted = await Report.findOneAndDelete({ _id: existing._id, owner: req.user.id, status: 'New' });
  if (!deleted) throw new HttpError(409, 'Staff have already started reviewing this report, so it can no longer be withdrawn.');
  await Notification.deleteMany({ report: deleted._id });
  await writeAudit(req.user, `Report ${deleted.trackingId} withdrawn by reporter`);
  res.status(204).end();
});

// ---------- Staff writes ----------
reportRoutes.patch('/:trackingId/status', requireCsrf, staffOnly, async (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) throw new HttpError(422, 'Status must be New, In review or Resolved.');

  const report = await findReport(req);
  const from = report.status;
  if (status !== from) {
    if (!TRANSITIONS[from].includes(status)) throw new HttpError(409, `A report cannot move from ${from} to ${status}.`);
    // Only succeeds if the status is still what we just read, so two staff members cannot overwrite each other
    const result = await Report.updateOne({ _id: report._id, status: from }, { $set: { status } });
    if (result.matchedCount === 0) throw new HttpError(409, 'This report was just changed by someone else. Check it and try again.');
    await writeAudit(req.user, `${report.trackingId} status changed from ${from} to ${status}`);
    await Notification.create({
      user: report.owner,
      report: report._id,
      message: `Your report ${report.trackingId} (${report.category}) moved from ${from} to ${status}.`,
    });
  }
  res.json({ trackingId: report.trackingId, status });
});

reportRoutes.post('/:trackingId/notes', requireCsrf, staffOnly, async (req, res) => {
  const note = text(req.body?.note);
  if (note.length < 3 || note.length > 200) throw new HttpError(422, 'A note must be 3 to 200 characters.');

  const report = await findReport(req);
  await Report.updateOne({ _id: report._id }, { $push: { notes: { body: note, author: req.user.id } } });
  await writeAudit(req.user, `Note added to ${report.trackingId}`);
  res.status(201).json({ report: formatReport(await findReport(req), req.user) });
});
