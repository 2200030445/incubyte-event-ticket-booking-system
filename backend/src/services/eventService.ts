import { getDatabase } from '../db/database';
import { Event } from '../types';

export interface CreateEventDTO {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  total_seats?: number;
}

export interface UpdateEventDTO {
  event_code?: string;
  name?: string;
  venue?: string;
  category?: string;
  date_time?: string;
  ticket_price?: number;
  seats_available?: number;
  total_seats?: number;
}

export interface SearchEventsFilter {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

export class EventService {
  async createEvent(data: CreateEventDTO): Promise<Event> {
    const {
      event_code,
      name,
      venue,
      category,
      date_time,
      ticket_price,
      seats_available,
    } = data;

    if (!event_code || !name || !venue || !category || !date_time) {
      throw { status: 400, message: 'All event fields are required.' };
    }

    if (ticket_price === undefined || ticket_price === null || Number(ticket_price) < 0) {
      throw { status: 400, message: 'Ticket price must be a non-negative number.' };
    }

    if (
      seats_available === undefined ||
      seats_available === null ||
      Number(seats_available) < 0 ||
      !Number.isInteger(Number(seats_available))
    ) {
      throw { status: 400, message: 'Seats available must be a non-negative integer.' };
    }

    const eventDate = new Date(date_time);
    if (isNaN(eventDate.getTime())) {
      throw { status: 400, message: 'Invalid date_time format.' };
    }

    const totalSeats = data.total_seats !== undefined ? Number(data.total_seats) : Number(seats_available);
    const db = await getDatabase();

    // Business rule: Unique event code
    const existing = await db.get<Event>(
      'SELECT id FROM events WHERE UPPER(event_code) = UPPER(?)',
      event_code.trim()
    );
    if (existing) {
      throw { status: 400, message: 'Event code already exists. Please choose a unique code.' };
    }

    const now = new Date().toISOString();
    const result = await db.run(
      `INSERT INTO events (
        event_code, name, venue, category, date_time, ticket_price, seats_available, total_seats, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      event_code.trim(),
      name.trim(),
      venue.trim(),
      category.trim().toLowerCase(),
      date_time,
      Number(ticket_price),
      Number(seats_available),
      totalSeats,
      now,
      now
    );

    const created = await this.getEventById(result.lastID!);
    return created;
  }

  async getUpcomingEvents(): Promise<Event[]> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    const events = await db.all<Event[]>(
      `SELECT * FROM events 
       WHERE date_time >= ? 
       ORDER BY date_time ASC`,
      now
    );

    return events;
  }

  async getAllEvents(): Promise<Event[]> {
    const db = await getDatabase();
    return db.all<Event[]>('SELECT * FROM events ORDER BY date_time ASC');
  }

  async searchEvents(filters: SearchEventsFilter): Promise<Event[]> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: any[] = [];

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase().trim()}%`);
    }

    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase().trim()}%`);
    }

    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase().trim());
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined && !isNaN(Number(filters.minPrice))) {
      conditions.push('ticket_price >= ?');
      params.push(Number(filters.minPrice));
    }

    if (filters.maxPrice !== undefined && !isNaN(Number(filters.maxPrice))) {
      conditions.push('ticket_price <= ?');
      params.push(Number(filters.maxPrice));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `SELECT * FROM events ${whereClause} ORDER BY date_time ASC`;

    return db.all<Event[]>(query, ...params);
  }

  async getEventById(id: number): Promise<Event> {
    const db = await getDatabase();
    const event = await db.get<Event>('SELECT * FROM events WHERE id = ?', id);
    if (!event) {
      throw { status: 404, message: 'Event not found.' };
    }
    return event;
  }

  async updateEvent(id: number, data: UpdateEventDTO): Promise<Event> {
    const db = await getDatabase();
    const current = await this.getEventById(id);

    if (data.event_code && data.event_code.trim().toUpperCase() !== current.event_code.toUpperCase()) {
      const existing = await db.get<Event>(
        'SELECT id FROM events WHERE UPPER(event_code) = UPPER(?) AND id != ?',
        data.event_code.trim(),
        id
      );
      if (existing) {
        throw { status: 400, message: 'Event code already exists. Please choose a unique code.' };
      }
    }

    if (data.ticket_price !== undefined && Number(data.ticket_price) < 0) {
      throw { status: 400, message: 'Ticket price must be non-negative.' };
    }

    if (data.seats_available !== undefined && (Number(data.seats_available) < 0 || !Number.isInteger(Number(data.seats_available)))) {
      throw { status: 400, message: 'Seats available must be a non-negative integer.' };
    }

    const updatedEvent_code = data.event_code ? data.event_code.trim() : current.event_code;
    const updatedName = data.name !== undefined ? data.name.trim() : current.name;
    const updatedVenue = data.venue !== undefined ? data.venue.trim() : current.venue;
    const updatedCategory = data.category !== undefined ? data.category.trim().toLowerCase() : current.category;
    const updatedDateTime = data.date_time !== undefined ? data.date_time : current.date_time;
    const updatedPrice = data.ticket_price !== undefined ? Number(data.ticket_price) : current.ticket_price;
    const updatedSeats = data.seats_available !== undefined ? Number(data.seats_available) : current.seats_available;
    const updatedTotalSeats = data.total_seats !== undefined ? Number(data.total_seats) : current.total_seats;
    const now = new Date().toISOString();

    await db.run(
      `UPDATE events SET
        event_code = ?,
        name = ?,
        venue = ?,
        category = ?,
        date_time = ?,
        ticket_price = ?,
        seats_available = ?,
        total_seats = ?,
        updated_at = ?
       WHERE id = ?`,
      updatedEvent_code,
      updatedName,
      updatedVenue,
      updatedCategory,
      updatedDateTime,
      updatedPrice,
      updatedSeats,
      updatedTotalSeats,
      now,
      id
    );

    return this.getEventById(id);
  }

  async deleteEvent(id: number): Promise<void> {
    const db = await getDatabase();
    await this.getEventById(id);
    await db.run('DELETE FROM events WHERE id = ?', id);
  }
}

export const eventService = new EventService();
