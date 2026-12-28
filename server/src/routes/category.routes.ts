import { Router } from 'express';
import * as catCtrl from '../controllers/category.controller';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createCategorySchema, updateCategorySchema } from '../validators/schemas';

const router = Router();

router.get('/', catCtrl.getCategories);
router.get('/:slug', catCtrl.getCategoryBySlug);
router.post('/', requireAuth, requireAdmin, validate(createCategorySchema), catCtrl.createCategory);
router.put('/:id', requireAuth, requireAdmin, validate(updateCategorySchema), catCtrl.updateCategory);
router.delete('/:id', requireAuth, requireAdmin, catCtrl.deleteCategory);

export default router;
