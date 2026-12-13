export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  created_at?: string;
}

export interface Event {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre' | string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  total_seats: number;
  created_at?: string;
  updated_at?: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booking_date: string;
  status: BookingStatus;
  event_name?: string;
  event_code?: string;
  venue?: string;
  category?: string;
  event_date_time?: string;
  ticket_price?: number;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}
