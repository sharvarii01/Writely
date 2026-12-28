import { Router } from 'express';
import * as commentCtrl from '../controllers/comment.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { commentSchema, reportCommentSchema } from '../validators/schemas';

const router = Router();

router.put('/:id', requireAuth, validate(commentSchema), commentCtrl.updateComment);
router.delete('/:id', requireAuth, commentCtrl.deleteComment);
router.post('/:id/replies', requireAuth, validate(commentSchema), commentCtrl.replyToComment);
router.post('/:id/like', requireAuth, commentCtrl.likeComment);
router.delete('/:id/like', requireAuth, commentCtrl.unlikeComment);
router.post('/:id/report', requireAuth, validate(reportCommentSchema), commentCtrl.reportComment);

export default router;
