import { Router } from 'express';
import { registerUser, loginUser, profileController } from '../controllers/user.controller';
import { jwtAuthGuard } from '../middlewares/auth.middleware';

const router = Router();

// router.get('/', getAllUsers);

router.post('/signup', registerUser);
router.post('/login', loginUser);
router.get('/profile', jwtAuthGuard, profileController);

export default router;