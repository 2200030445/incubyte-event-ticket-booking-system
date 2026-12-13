import { createApp } from './app';
import { getDatabase } from './db/database';
import { seedDatabase } from './db/seed';

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  const db = await getDatabase();
  const eventCount = await db.get<{ count: number }>('SELECT count(*) as count FROM events');
  
  if (!eventCount || eventCount.count === 0) {
    console.log('No events found in database. Seeding initial data...');
    await seedDatabase();
  }

  const app = createApp();

  app.listen(PORT, () => {
    console.log(`🚀 Event Ticket Booking Backend running on http://localhost:${PORT}`);
    console.log(`📖 API Base URL: http://localhost:${PORT}/api`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
