import { Router } from 'express';
import * as userCtrl from '../controllers/user.controller';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateProfileSchema } from '../validators/schemas';

const router = Router();

router.put('/profile', requireAuth, validate(updateProfileSchema), userCtrl.updateProfile);
router.get('/:username', userCtrl.getUserProfile);
router.get('/:username/posts', optionalAuth, userCtrl.getUserPosts);

export default router;
