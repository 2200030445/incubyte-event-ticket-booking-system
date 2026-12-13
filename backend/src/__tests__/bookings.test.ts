import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../app';
import { getDatabase, closeDatabase } from '../db/database';
import { Database } from 'sqlite';
import { generateToken } from '../middleware/auth';

describe('Bookings and Seats API (TDD Kata)', () => {
  let app: Express;
  let db: Database;
  let user1Token: string;
  let user2Token: string;
  let adminToken: string;
  let futureEventId: number;
  let pastEventId: number;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret-key-12345';
    db = await getDatabase(':memory:');
    app = createApp();

    user1Token = generateToken({
      userId: 1,
      email: 'user1@example.com',
      name: 'User One',
      role: 'user',
    });

    user2Token = generateToken({
      userId: 2,
      email: 'user2@example.com',
      name: 'User Two',
      role: 'user',
    });

    adminToken = generateToken({
      userId: 99,
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin',
    });
  });

  afterAll(async () => {
    await closeDatabase();
  });

  beforeEach(async () => {
    await db.exec('DELETE FROM bookings');
    await db.exec('DELETE FROM events');
    await db.exec('DELETE FROM users');

    await db.run(
      `INSERT INTO users (id, email, password, name, role, created_at) VALUES 
       (1, 'user1@example.com', 'hash', 'User One', 'user', datetime('now')),
       (2, 'user2@example.com', 'hash', 'User Two', 'user', datetime('now')),
       (99, 'admin@example.com', 'hash', 'Admin User', 'admin', datetime('now'))`
    );

    const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

    const futureRes = await db.run(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
       VALUES ('ROCK-FUT', 'Rock Gala', 'Metro Hall', 'concert', ?, 50.0, 10, 10, datetime('now'), datetime('now'))`,
      futureDate
    );
    futureEventId = futureRes.lastID!;

    const pastRes = await db.run(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at)
       VALUES ('ROCK-PAST', 'Old Concert', 'Old Hall', 'concert', ?, 30.0, 10, 10, datetime('now'), datetime('now'))`,
      pastDate
    );
    pastEventId = pastRes.lastID!;
  });

  describe('POST /api/events/:id/book (Book Tickets)', () => {
    it('should successfully book tickets, decrease available seats, and calculate total price', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.tickets).toBe(3);
      expect(res.body.total_price).toBe(150.0); // 3 * 50.0
      expect(res.body.status).toBe('confirmed');

      // Verify seats decreased in database
      const event = await db.get('SELECT seats_available FROM events WHERE id = ?', futureEventId);
      expect(event.seats_available).toBe(7);
    });

    it('should reject booking if requested tickets exceed available seats (400) and keep seats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 15 }); // Only 10 available

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/exceeds available seats/i);

      const event = await db.get('SELECT seats_available FROM events WHERE id = ?', futureEventId);
      expect(event.seats_available).toBe(10);
    });

    it('should reject booking with 0 or negative tickets (400)', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 0 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/at least 1/i);

      const resNeg = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: -2 });

      expect(resNeg.status).toBe(400);
    });

    it('should reject booking with fractional tickets (400)', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2.5 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/whole number/i);
    });

    it('should reject booking for past events (400)', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past/i);
    });

    it('should reject booking if event does not exist (404)', async () => {
      const res = await request(app)
        .post('/api/events/9999/book')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });

    it('should reject booking without authorization token (401)', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .send({ tickets: 1 });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/events/:id/add-seats (Admin Only)', () => {
    it('should allow admin to add seats to an event', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seats_available).toBe(60); // 10 + 50
      expect(res.body.total_seats).toBe(60);

      const event = await db.get('SELECT seats_available, total_seats FROM events WHERE id = ?', futureEventId);
      expect(event.seats_available).toBe(60);
    });

    it('should reject add-seats by regular user (403)', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ seats: 50 });

      expect(res.status).toBe(403);
    });

    it('should reject invalid seat count (400)', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: -10 });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me (User Bookings)', () => {
    it('should return only the logged-in user bookings with event details', async () => {
      // Direct insertion for testing GET /api/bookings/me if needed or API book
      await db.run(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booking_date, status)
         VALUES (1, ?, 2, 100.0, datetime('now'), 'confirmed'),
                (2, ?, 1, 50.0, datetime('now'), 'confirmed')`,
        futureEventId, futureEventId
      );

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
      expect(res.body[0].tickets).toBe(2);
      expect(res.body[0].event_name).toBe('Rock Gala');
    });

    it('should return empty list if user has no bookings', async () => {
      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  describe('POST /api/bookings/:id/cancel (Cancel Booking)', () => {
    let bookingId: number;

    beforeEach(async () => {
      const res = await db.run(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booking_date, status)
         VALUES (1, ?, 4, 200.0, datetime('now'), 'confirmed')`,
        futureEventId
      );
      bookingId = res.lastID!;
      await db.run('UPDATE events SET seats_available = seats_available - 4 WHERE id = ?', futureEventId);
    });

    it('should allow the owner to cancel booking and return seats to event', async () => {
      // Before cancellation, seats are 10 - 4 = 6
      const beforeEvent = await db.get('SELECT seats_available FROM events WHERE id = ?', futureEventId);
      expect(beforeEvent.seats_available).toBe(6);

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.booking.status).toBe('cancelled');

      // After cancellation, seats should be restored to 10
      const afterEvent = await db.get('SELECT seats_available FROM events WHERE id = ?', futureEventId);
      expect(afterEvent.seats_available).toBe(10);
    });

    it('should reject cancellation by another user (403)', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/unauthorized|not your booking/i);
    });

    it('should reject cancelling an already cancelled booking (400)', async () => {
      await db.run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", bookingId);

      const resAgain = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(resAgain.status).toBe(400);
      expect(resAgain.body.error).toMatch(/already cancelled/i);
    });

    it('should reject cancelling a booking for an event that has already started (400)', async () => {
      const pastBooking = await db.run(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booking_date, status)
         VALUES (1, ?, 2, 60.0, datetime('now'), 'confirmed')`,
        pastEventId
      );

      const res = await request(app)
        .post(`/api/bookings/${pastBooking.lastID}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/started|past/i);
    });
  });
});
