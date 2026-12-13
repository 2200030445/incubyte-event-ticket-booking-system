import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Protected user booking routes
router.get('/me', authenticateToken as any, bookingController.getUserBookings.bind(bookingController));
router.post('/:id/cancel', authenticateToken as any, bookingController.cancelBooking.bind(bookingController));

export default router;
