import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Report } from './models/Report.js';
import { AuditLog } from './models/AuditLog.js';
import { Counter } from './models/Counter.js';
import { Notification } from './models/Notification.js';
import { users, reports } from './seedData.js';

// Clears the app's collections and puts the demo data back. Used by `npm run seed` and the tests.
export async function seedDatabase() {
  const models = [User, Report, AuditLog, Notification, Counter];
  await Promise.all(models.map((model) => model.deleteMany({})));
  await Promise.all(models.map((model) => model.init()));   // make sure unique indexes exist

  const ids = {};
  for (const { username, password, role } of users) {
    const user = await User.create({ username, role, passwordHash: await bcrypt.hash(password, 10) });
    ids[username] = user._id;
  }

  await Report.insertMany(reports.map((r, i) => ({
    trackingId: `CSR-${1001 + i}`,
    owner: ids[r.owner],
    category: r.category,
    location: r.location,
    incidentDate: r.date,
    severity: r.severity,
    description: r.description,
    status: r.status,
    notes: r.notes.map((n) => ({ body: n.body, author: ids.staff, createdAt: new Date(n.at) })),
    createdAt: new Date(`${r.date}T08:00:00+05:00`),
  })));
  await Counter.create({ _id: 'report', seq: reports.length });

  return { users: users.length, reports: reports.length };
}
