const express = require('express');
const blogs = require('../controllers/blog.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const upload = require('../middleware/upload.middleware');
const router = express.Router();

router.get('/', blogs.getBlogs);
router.get('/:slug', blogs.getBlogBySlug);
router.post('/', protect, authorize('poster'), upload.single('coverImage'), blogs.createBlog);
router.put('/:id', protect, authorize('poster', 'admin'), upload.single('coverImage'), blogs.updateBlog);
router.delete('/:id', protect, authorize('poster', 'admin'), blogs.deleteBlog);
router.post('/:id/like', protect, authorize('user', 'poster'), blogs.toggleLike);
router.patch('/:id/category', protect, authorize('admin'), blogs.updateCategory);

module.exports = router;
