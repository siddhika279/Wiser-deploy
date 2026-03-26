import { Router } from 'express';
import { jwtAuthGuard } from '../middlewares/auth.middleware';
import { getPublicTransportRoutes, saveCarbonSavings } from '../controllers/public-transport.controller';

const router = Router();

// Public transport routes - no auth required for route search
router.post('/routes', getPublicTransportRoutes);

// Carbon tracking - auth required
router.post('/carbon/save', jwtAuthGuard, saveCarbonSavings);

export default router;
