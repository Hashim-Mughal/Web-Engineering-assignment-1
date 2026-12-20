// Run with: npm run seed   (resets the database to the demo data)
import { config } from './config.js';
import { connectDb, disconnectDb } from './db.js';
import { seedDatabase } from './seedDatabase.js';

try {
  await connectDb(config.mongoUri);
  const counts = await seedDatabase();
  console.log(`Seeded ${counts.users} users and ${counts.reports} reports.`);
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
