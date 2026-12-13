import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../app';
import { getDatabase, closeDatabase } from '../db/database';
import { Database } from 'sqlite';
import { generateToken } from '../middleware/auth';

describe('Events API (TDD Kata)', () => {
  let app: Express;
  let db: Database;
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret-key-12345';
    db = await getDatabase(':memory:');
    app = createApp();

    adminToken = generateToken({
      userId: 1,
      email: 'admin@test.com',
      name: 'Admin Tester',
      role: 'admin',
    });

    userToken = generateToken({
      userId: 2,
      email: 'user@test.com',
      name: 'Regular User',
      role: 'user',
    });
  });

  afterAll(async () => {
    await closeDatabase();
  });

  beforeEach(async () => {
    await db.exec('DELETE FROM bookings');
    await db.exec('DELETE FROM events');
  });

  describe('POST /api/events (Create Event - Admin Only)', () => {
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    it('should allow admin to create a new event with valid data', async () => {
      const newEvent = {
        event_code: 'ROCK-2026',
        name: 'Rock Music Festival',
        venue: 'Grand Arena',
        category: 'concert',
        date_time: futureDate,
        ticket_price: 150.0,
        seats_available: 500,
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newEvent);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.event_code).toBe('ROCK-2026');
      expect(res.body.name).toBe('Rock Music Festival');
      expect(res.body.seats_available).toBe(500);
      expect(res.body.ticket_price).toBe(150.0);
    });

    it('should reject creation by non-admin user (403)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          event_code: 'CONF-2026',
          name: 'Tech Conference',
          venue: 'Convention Center',
          category: 'conference',
          date_time: futureDate,
          ticket_price: 299,
          seats_available: 200,
        });

      expect(res.status).toBe(403);
      expect(res.body).toHaveProperty('error');
    });

    it('should reject creation without token (401)', async () => {
      const res = await request(app)
        .post('/api/events')
        .send({
          event_code: 'CONF-2026',
          name: 'Tech Conference',
          venue: 'Convention Center',
          category: 'conference',
          date_time: futureDate,
          ticket_price: 299,
          seats_available: 200,
        });

      expect(res.status).toBe(401);
    });

    it('should reject creation if event_code already exists (400)', async () => {
      const eventData = {
        event_code: 'UNIQUE-001',
        name: 'First Tech Summit',
        venue: 'Hall A',
        category: 'conference',
        date_time: futureDate,
        ticket_price: 100,
        seats_available: 100,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(eventData);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...eventData,
          name: 'Second Tech Summit with same code',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/event code already exists/i);
    });

    it('should reject creation with negative ticket price or seats (400)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'NEG-001',
          name: 'Invalid Event',
          venue: 'Hall A',
          category: 'theatre',
          date_time: futureDate,
          ticket_price: -10,
          seats_available: 100,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events (List Upcoming Events)', () => {
    beforeEach(async () => {
      const future1 = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
      const future2 = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
      const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

      await db.run(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
         VALUES
         ('EVT-PAST', 'Past Concert', 'Arena 1', 'concert', ?, 50, 100, 100, ?, ?),
         ('EVT-FUT1', 'Upcoming Tech 1', 'Hall 1', 'conference', ?, 120, 50, 50, ?, ?),
         ('EVT-FUT2', 'Upcoming Theatre 2', 'Stage 2', 'theatre', ?, 80, 75, 75, ?, ?)`,
        past, past, past,
        future1, future1, future1,
        future2, future2, future2
      );
    });

    it('should return list of upcoming events ordered by date', async () => {
      const res = await request(app).get('/api/events');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2);
      expect(res.body[0].event_code).toBe('EVT-FUT1');
      expect(res.body[1].event_code).toBe('EVT-FUT2');
    });
  });

  describe('GET /api/events/search (Search & Filter)', () => {
    beforeEach(async () => {
      const now = Date.now();
      const d1 = new Date(now + 1 * 24 * 60 * 60 * 1000).toISOString();
      const d2 = new Date(now + 10 * 24 * 60 * 60 * 1000).toISOString();
      const d3 = new Date(now + 20 * 24 * 60 * 60 * 1000).toISOString();

      await db.run(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
         VALUES
         ('JAZZ-01', 'Smooth Jazz Night', 'Blue Note Club', 'concert', ?, 45, 80, 80, ?, ?),
         ('AI-CONF', 'Global AI Summit', 'Metro Convention Center', 'conference', ?, 250, 200, 200, ?, ?),
         ('SOCCER-99', 'City Derby Soccer Match', 'National Stadium', 'sports', ?, 60, 500, 500, ?, ?)`,
        d1, d1, d1,
        d2, d2, d2,
        d3, d3, d3
      );
    });

    it('should search events by name keyword (case-insensitive)', async () => {
      const res = await request(app).get('/api/events/search?name=jazz');

      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].event_code).toBe('JAZZ-01');
    });

    it('should filter events by venue', async () => {
      const res = await request(app).get('/api/events/search?venue=Metro');

      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].event_code).toBe('AI-CONF');
    });

    it('should filter events by category', async () => {
      const res = await request(app).get('/api/events/search?category=sports');

      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].event_code).toBe('SOCCER-99');
    });

    it('should filter events by price range', async () => {
      const res = await request(app).get('/api/events/search?minPrice=50&maxPrice=100');

      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].event_code).toBe('SOCCER-99');
    });

    it('should filter events by date range', async () => {
      const now = Date.now();
      const start = new Date(now + 5 * 24 * 60 * 60 * 1000).toISOString();
      const end = new Date(now + 15 * 24 * 60 * 60 * 1000).toISOString();

      const res = await request(app).get(`/api/events/search?startDate=${start}&endDate=${end}`);

      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].event_code).toBe('AI-CONF');
    });
  });

  describe('PUT /api/events/:id (Update Event - Admin Only)', () => {
    let eventId: number;

    beforeEach(async () => {
      const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
      const res = await db.run(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
         VALUES ('UPDATE-01', 'Original Name', 'Original Venue', 'concert', ?, 100, 50, 50, ?, ?)`,
        future, future, future
      );
      eventId = res.lastID!;

      await db.run(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
         VALUES ('UPDATE-02', 'Other Event', 'Other Venue', 'theatre', ?, 80, 40, 40, ?, ?)`,
        future, future, future
      );
    });

    it('should allow admin to update event details', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Name',
          venue: 'Updated Venue',
          ticket_price: 120,
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Updated Name');
      expect(res.body.venue).toBe('Updated Venue');
      expect(res.body.ticket_price).toBe(120);
    });

    it('should reject updating event_code to an existing code from another event (400)', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: 'UPDATE-02',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/event code already exists/i);
    });

    it('should reject update from regular user (403)', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Hacked Name',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id (Delete Event - Admin Only)', () => {
    let eventId: number;

    beforeEach(async () => {
      const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
      const res = await db.run(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
         VALUES ('DEL-01', 'Delete Me', 'Venue', 'sports', ?, 50, 100, 100, ?, ?)`,
        future, future, future
      );
      eventId = res.lastID!;
    });

    it('should allow admin to delete an event', async () => {
      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/deleted successfully/i);

      const check = await db.get('SELECT * FROM events WHERE id = ?', eventId);
      expect(check).toBeUndefined();
    });

    it('should reject delete from regular user (403)', async () => {
      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });
});
