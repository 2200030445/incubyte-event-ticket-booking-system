import { Router } from 'express';
import { eventController } from '../controllers/eventController';
import { bookingController } from '../controllers/bookingController';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

// Public / Protected read routes
router.get('/', eventController.getUpcomingEvents.bind(eventController));
router.get('/all', eventController.getAllEvents.bind(eventController));
router.get('/search', eventController.searchEvents.bind(eventController));
router.get('/:id', eventController.getEventById.bind(eventController));

// Protected Booking & Seat modification endpoints on events
router.post('/:id/book', authenticateToken as any, bookingController.bookTickets.bind(bookingController));
router.post('/:id/add-seats', authenticateToken as any, requireAdmin as any, bookingController.addSeats.bind(bookingController));

// Protected Admin CRUD routes
router.post('/', authenticateToken as any, requireAdmin as any, eventController.createEvent.bind(eventController));
router.put('/:id', authenticateToken as any, requireAdmin as any, eventController.updateEvent.bind(eventController));
router.delete('/:id', authenticateToken as any, requireAdmin as any, eventController.deleteEvent.bind(eventController));

export default router;
