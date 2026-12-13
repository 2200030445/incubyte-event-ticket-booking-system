import { getDatabase } from '../db/database';
import { Booking, Event } from '../types';

export class BookingService {
  async bookTickets(userId: number, eventId: number, tickets: number): Promise<Booking> {
    if (tickets === undefined || tickets === null) {
      throw { status: 400, message: 'Ticket count is required.' };
    }

    const numTickets = Number(tickets);
    if (!Number.isInteger(numTickets) || numTickets < 1) {
      throw { status: 400, message: 'Number of tickets must be a whole number of at least 1.' };
    }

    const db = await getDatabase();

    const event = await db.get<Event>('SELECT * FROM events WHERE id = ?', eventId);
    if (!event) {
      throw { status: 404, message: 'Event not found.' };
    }

    // Business rule: No past events
    const eventTime = new Date(event.date_time).getTime();
    if (eventTime <= Date.now()) {
      throw { status: 400, message: 'Cannot book tickets for past or already started events.' };
    }

    // Business rule: Ticket count must not exceed seats available
    if (numTickets > event.seats_available) {
      throw {
        status: 400,
        message: `Requested ${numTickets} tickets exceeds available seats (${event.seats_available}).`,
      };
    }

    const totalPrice = Number((event.ticket_price * numTickets).toFixed(2));
    const bookingDate = new Date().toISOString();

    // Use transaction for atomic consistency
    await db.exec('BEGIN TRANSACTION;');
    try {
      await db.run(
        'UPDATE events SET seats_available = seats_available - ? WHERE id = ?',
        numTickets,
        eventId
      );

      const result = await db.run(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booking_date, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`,
        userId,
        eventId,
        numTickets,
        totalPrice,
        bookingDate
      );

      await db.exec('COMMIT;');

      const bookingId = result.lastID!;
      return this.getBookingById(bookingId);
    } catch (err) {
      await db.exec('ROLLBACK;');
      throw err;
    }
  }

  async addSeats(eventId: number, seats: number): Promise<Event> {
    if (seats === undefined || seats === null) {
      throw { status: 400, message: 'Seats count is required.' };
    }

    const numSeats = Number(seats);
    if (!Number.isInteger(numSeats) || numSeats < 1) {
      throw { status: 400, message: 'Number of seats must be a positive integer.' };
    }

    const db = await getDatabase();
    const event = await db.get<Event>('SELECT * FROM events WHERE id = ?', eventId);
    if (!event) {
      throw { status: 404, message: 'Event not found.' };
    }

    const now = new Date().toISOString();
    await db.run(
      `UPDATE events 
       SET seats_available = seats_available + ?, 
           total_seats = total_seats + ?,
           updated_at = ?
       WHERE id = ?`,
      numSeats,
      numSeats,
      now,
      eventId
    );

    const updated = await db.get<Event>('SELECT * FROM events WHERE id = ?', eventId);
    return updated!;
  }

  async getUserBookings(userId: number): Promise<Booking[]> {
    const db = await getDatabase();
    const bookings = await db.all<Booking[]>(
      `SELECT 
        b.id,
        b.user_id,
        b.event_id,
        b.tickets,
        b.total_price,
        b.booking_date,
        b.status,
        e.name AS event_name,
        e.event_code,
        e.venue,
        e.category,
        e.date_time AS event_date_time,
        e.ticket_price
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.user_id = ?
       ORDER BY b.booking_date DESC`,
      userId
    );

    return bookings;
  }

  async getBookingById(bookingId: number): Promise<Booking> {
    const db = await getDatabase();
    const booking = await db.get<Booking>(
      `SELECT 
        b.id,
        b.user_id,
        b.event_id,
        b.tickets,
        b.total_price,
        b.booking_date,
        b.status,
        e.name AS event_name,
        e.event_code,
        e.venue,
        e.category,
        e.date_time AS event_date_time,
        e.ticket_price
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = ?`,
      bookingId
    );

    if (!booking) {
      throw { status: 404, message: 'Booking not found.' };
    }

    return booking;
  }

  async cancelBooking(bookingId: number, userId: number): Promise<{ message: string; booking: Booking }> {
    const db = await getDatabase();

    const booking = await db.get<any>(
      `SELECT b.*, e.date_time AS event_date_time 
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = ?`,
      bookingId
    );

    if (!booking) {
      throw { status: 404, message: 'Booking not found.' };
    }

    // Business rule: Only the user who made a booking can cancel it
    if (booking.user_id !== userId) {
      throw { status: 403, message: 'Unauthorized. You can only cancel your own bookings.' };
    }

    // Business rule: A booking cannot be cancelled twice
    if (booking.status === 'cancelled') {
      throw { status: 400, message: 'Booking is already cancelled.' };
    }

    // Business rule: Cancellation only before the event starts
    const eventTime = new Date(booking.event_date_time).getTime();
    if (eventTime <= Date.now()) {
      throw { status: 400, message: 'Cannot cancel booking for an event that has already started.' };
    }

    // Perform cancellation and restore seats atomically
    await db.exec('BEGIN TRANSACTION;');
    try {
      await db.run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", bookingId);
      await db.run(
        'UPDATE events SET seats_available = seats_available + ? WHERE id = ?',
        booking.tickets,
        booking.event_id
      );
      await db.exec('COMMIT;');
    } catch (err) {
      await db.exec('ROLLBACK;');
      throw err;
    }

    const updatedBooking = await this.getBookingById(bookingId);
    return {
      message: 'Booking cancelled successfully. Seats returned to event availability.',
      booking: updatedBooking,
    };
  }
}

export const bookingService = new BookingService();
