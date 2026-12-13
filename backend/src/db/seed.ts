import bcrypt from 'bcryptjs';
import { getDatabase, closeDatabase } from './database';

export async function seedDatabase(): Promise<void> {
  const db = await getDatabase();

  console.log('🌱 Seeding database...');

  // Ensure clean tables
  await db.exec(`
    DELETE FROM bookings;
    DELETE FROM events;
    DELETE FROM users;
  `);

  const passwordHash = await bcrypt.hash('password123', 10);
  const now = new Date();

  // Create Admin and Regular Users
  await db.run(
    `INSERT INTO users (id, email, password, name, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    1,
    'admin@events.com',
    passwordHash,
    'Admin Coordinator',
    'admin',
    now.toISOString()
  );

  await db.run(
    `INSERT INTO users (id, email, password, name, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    2,
    'user@events.com',
    passwordHash,
    'John Doe',
    'user',
    now.toISOString()
  );

  await db.run(
    `INSERT INTO users (id, email, password, name, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    3,
    'jane@events.com',
    passwordHash,
    'Jane Smith',
    'user',
    now.toISOString()
  );

  // Helper to create dates relative to now
  const daysFromNow = (days: number, hours = 19): string => {
    const d = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    d.setHours(hours, 0, 0, 0);
    return d.toISOString();
  };

  const sampleEvents = [
    {
      event_code: 'CONC-ROCK-01',
      name: 'Coldplay: Music of the Spheres World Tour',
      venue: 'Wembley Stadium, London',
      category: 'concert',
      date_time: daysFromNow(7, 20),
      ticket_price: 125.0,
      seats_available: 150,
      total_seats: 150,
    },
    {
      event_code: 'TECH-AI-2026',
      name: 'Global AI & Software Architecture Summit',
      venue: 'San Francisco Convention Center',
      category: 'conference',
      date_time: daysFromNow(14, 9),
      ticket_price: 349.0,
      seats_available: 80,
      total_seats: 100,
    },
    {
      event_code: 'THEA-HAM-01',
      name: 'Hamilton: An American Musical',
      venue: 'Richard Rodgers Theatre, Broadway NYC',
      category: 'theatre',
      date_time: daysFromNow(4, 19),
      ticket_price: 180.0,
      seats_available: 45,
      total_seats: 50,
    },
    {
      event_code: 'SPRT-UCL-2026',
      name: 'UEFA Champions League Semi-Final: Real Madrid vs Bayern',
      venue: 'Santiago Bernabéu, Madrid',
      category: 'sports',
      date_time: daysFromNow(21, 21),
      ticket_price: 210.0,
      seats_available: 200,
      total_seats: 200,
    },
    {
      event_code: 'CONC-JAZZ-99',
      name: 'Montreux Jazz Festival Showcase',
      venue: 'Auditorium Stravinski, Montreux',
      category: 'concert',
      date_time: daysFromNow(30, 20),
      ticket_price: 95.0,
      seats_available: 120,
      total_seats: 120,
    },
    {
      event_code: 'CONF-REACT-01',
      name: 'React & Modern Frontend Conference 2026',
      venue: 'ExCeL London',
      category: 'conference',
      date_time: daysFromNow(45, 10),
      ticket_price: 199.0,
      seats_available: 300,
      total_seats: 300,
    },
  ];

  for (const evt of sampleEvents) {
    const res = await db.run(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      evt.event_code,
      evt.name,
      evt.venue,
      evt.category,
      evt.date_time,
      evt.ticket_price,
      evt.seats_available,
      evt.total_seats,
      now.toISOString(),
      now.toISOString()
    );

    // Add a sample booking for Coldplay
    if (evt.event_code === 'CONC-ROCK-01') {
      await db.run(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booking_date, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`,
        2,
        res.lastID,
        2,
        250.0,
        now.toISOString()
      );
    }
  }

  console.log('✅ Seed complete!');
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await closeDatabase();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed error:', err);
      await closeDatabase();
      process.exit(1);
    });
}
