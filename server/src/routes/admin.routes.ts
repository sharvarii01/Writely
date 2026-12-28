import { Router } from 'express';
import * as adminCtrl from '../controllers/admin.controller';
import { deletePost } from '../controllers/post.controller';
import { deleteComment } from '../controllers/comment.controller';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateUserStatusSchema, toggleFeaturedSchema } from '../validators/schemas';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/dashboard', adminCtrl.getDashboardStats);
router.get('/users', adminCtrl.getAdminUsers);
router.patch('/users/:id/status', validate(updateUserStatusSchema), adminCtrl.updateUserStatus);
router.get('/posts', adminCtrl.getAdminPosts);
router.patch('/posts/:id/featured', validate(toggleFeaturedSchema), adminCtrl.toggleFeaturedPost);
router.delete('/posts/:id', deletePost);
router.get('/comments', adminCtrl.getAdminComments);
router.patch('/comments/:id/dismiss-report', adminCtrl.dismissCommentReport);
router.delete('/comments/:id', deleteComment);

export default router;
