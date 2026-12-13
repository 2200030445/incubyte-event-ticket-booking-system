import { Response, NextFunction } from 'express';
import { bookingService } from '../services/bookingService';
import { AuthenticatedRequest } from '../middleware/auth';

export class BookingController {
  async bookTickets(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = parseInt(req.params.id, 10);
      const userId = req.user!.userId;
      const { tickets } = req.body;

      const booking = await bookingService.bookTickets(userId, eventId, tickets);
      res.status(201).json(booking);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }

  async addSeats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = parseInt(req.params.id, 10);
      const { seats } = req.body;

      const event = await bookingService.addSeats(eventId, seats);
      res.status(200).json(event);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }

  async getUserBookings(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const bookings = await bookingService.getUserBookings(userId);
      res.status(200).json(bookings);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }

  async cancelBooking(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookingId = parseInt(req.params.id, 10);
      const userId = req.user!.userId;

      const result = await bookingService.cancelBooking(bookingId, userId);
      res.status(200).json(result);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }
}

export const bookingController = new BookingController();
