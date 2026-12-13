import { Request, Response, NextFunction } from 'express';
import { eventService } from '../services/eventService';

export class EventController {
  async createEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.createEvent(req.body);
      res.status(201).json(event);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }

  async getUpcomingEvents(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.getUpcomingEvents();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async getAllEvents(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.getAllEvents();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async searchEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = {
        name: req.query.name as string,
        venue: req.query.venue as string,
        category: req.query.category as string,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
        maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      };

      const events = await eventService.searchEvents(filters);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async getEventById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const event = await eventService.getEventById(id);
      res.status(200).json(event);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }

  async updateEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const updated = await eventService.updateEvent(id, req.body);
      res.status(200).json(updated);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }

  async deleteEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      await eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully.' });
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
      } else {
        next(err);
      }
    }
  }
}

export const eventController = new EventController();
