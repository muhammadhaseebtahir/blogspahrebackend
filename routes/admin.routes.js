const express = require('express');
const admin = require('../controllers/admin.controller');
const blogs = require('../controllers/blog.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/stats', admin.getStats);
router.get('/activity-feed', admin.getActivityFeed);
router.get('/chart-data', admin.getChartData);
router.get('/posters', admin.getPosters);
router.post('/posters', admin.createPoster);
router.patch('/posters/:id/block', admin.toggleBlockPoster);
router.delete('/posters/:id', admin.deletePoster);
router.get('/blogs', admin.getBlogs);
router.delete('/blogs/:id', blogs.deleteBlog);
router.get('/moderation-log', admin.getModerationLog);

module.exports = router;
