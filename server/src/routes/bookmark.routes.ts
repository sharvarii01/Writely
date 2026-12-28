import { Router } from 'express';
import * as interactionCtrl from '../controllers/interaction.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, interactionCtrl.getBookmarks);
router.post('/:postId', requireAuth, interactionCtrl.addBookmark);
router.delete('/:postId', requireAuth, interactionCtrl.removeBookmark);

export default router;
