import { Router } from 'express';
import * as postCtrl from '../controllers/post.controller';
import * as commentCtrl from '../controllers/comment.controller';
import * as interactionCtrl from '../controllers/interaction.controller';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createPostSchema, updatePostSchema, commentSchema } from '../validators/schemas';
import { uploadImageMiddleware } from '../middleware/upload';

const router = Router();

// Discovery & static routes first (before :slug)
router.get('/', optionalAuth, postCtrl.getPosts);
router.get('/featured', optionalAuth, postCtrl.getFeaturedPosts);
router.get('/trending', optionalAuth, postCtrl.getTrendingPosts);
router.get('/search', optionalAuth, postCtrl.searchPosts);
router.get('/my', requireAuth, postCtrl.getMyPosts);
router.get('/id/:id', requireAuth, postCtrl.getPostByIdForEdit);
router.post('/upload', requireAuth, uploadImageMiddleware.single('image'), postCtrl.uploadImage);

// Post comments & likes
router.get('/:postId/comments', optionalAuth, commentCtrl.getCommentsByPost);
router.post('/:postId/comments', requireAuth, validate(commentSchema), commentCtrl.createComment);
router.post('/:postId/like', requireAuth, interactionCtrl.likePost);
router.delete('/:postId/like', requireAuth, interactionCtrl.unlikePost);

// CRUD
router.post('/', requireAuth, validate(createPostSchema), postCtrl.createPost);
router.put('/:id', requireAuth, validate(updatePostSchema), postCtrl.updatePost);
router.delete('/:id', requireAuth, postCtrl.deletePost);

// Read by slug (must remain last)
router.get('/:slug', optionalAuth, postCtrl.getPostBySlug);

export default router;
