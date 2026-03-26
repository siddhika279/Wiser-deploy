import { Router } from 'express';
import { jwtAuthGuard } from '../middlewares/auth.middleware';
import {
    updateRide,
    createRide,
    getAvailableRides,
    getGuestRideCount,
    getIncomingRequests,
    requestRide,
    getMyBookings,
    cancelBooking,
    getMyCreatedRides,
    deleteRide,
    completeRide
} from '../controllers/ride.controller';


const router = Router();

router.get('/guest/count', getGuestRideCount);

router.post('/allrides',jwtAuthGuard, createRide);
router.get('/allrides', jwtAuthGuard, getAvailableRides);
router.post('/requests/joinride', jwtAuthGuard, requestRide);
router.get('/requests/incoming', jwtAuthGuard, getIncomingRequests);
router.patch('/requests/update', jwtAuthGuard, updateRide);
router.get('/my-bookings', jwtAuthGuard, getMyBookings);
router.patch('/my-bookings/cancel', jwtAuthGuard, cancelBooking);
router.get('/my-rides', jwtAuthGuard, getMyCreatedRides);
router.delete('/my-rides/', jwtAuthGuard, deleteRide);
router.patch('/complete', jwtAuthGuard, completeRide)


export default router;