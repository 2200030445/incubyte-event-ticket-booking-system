import { Event, Booking, User, SearchFilters } from '../types';

const API_BASE = '/api';

function getHeaders(): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const token = localStorage.getItem('event_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorMsg = data.error || data.message || `Request failed with status ${res.status}`;
    throw new Error(errorMsg);
  }
  return data as T;
}

export const api = {
  // Auth
  async register(data: { email: string; password: string; name: string; role?: string }): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async login(data: { email: string; password: string }): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  // Events
  async getUpcomingEvents(): Promise<Event[]> {
    const res = await fetch(`${API_BASE}/events`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async getAllEvents(): Promise<Event[]> {
    const res = await fetch(`${API_BASE}/events/all`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async searchEvents(filters: SearchFilters): Promise<Event[]> {
    const params = new URLSearchParams();
    if (filters.name) params.append('name', filters.name);
    if (filters.venue) params.append('venue', filters.venue);
    if (filters.category) params.append('category', filters.category);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.minPrice !== undefined && filters.minPrice !== null && !isNaN(filters.minPrice)) {
      params.append('minPrice', filters.minPrice.toString());
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== null && !isNaN(filters.maxPrice)) {
      params.append('maxPrice', filters.maxPrice.toString());
    }

    const res = await fetch(`${API_BASE}/events/search?${params.toString()}`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async getEventById(id: number): Promise<Event> {
    const res = await fetch(`${API_BASE}/events/${id}`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async createEvent(event: Partial<Event>): Promise<Event> {
    const res = await fetch(`${API_BASE}/events`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(event),
    });
    return handleResponse(res);
  },

  async updateEvent(id: number, event: Partial<Event>): Promise<Event> {
    const res = await fetch(`${API_BASE}/events/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(event),
    });
    return handleResponse(res);
  },

  async deleteEvent(id: number): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/events/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // Bookings
  async bookTickets(eventId: number, tickets: number): Promise<Booking> {
    const res = await fetch(`${API_BASE}/events/${eventId}/book`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ tickets }),
    });
    return handleResponse(res);
  },

  async addSeats(eventId: number, seats: number): Promise<Event> {
    const res = await fetch(`${API_BASE}/events/${eventId}/add-seats`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ seats }),
    });
    return handleResponse(res);
  },

  async getMyBookings(): Promise<Booking[]> {
    const res = await fetch(`${API_BASE}/bookings/me`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async cancelBooking(bookingId: number): Promise<{ message: string; booking: Booking }> {
    const res = await fetch(`${API_BASE}/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },
};
