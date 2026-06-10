const express = require('express');
const poster = require('../controllers/poster.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const router = express.Router();

router.use(protect, authorize('poster'));
router.get('/stats', poster.getStats);
router.get('/blogs', poster.getBlogs);

module.exports = router;
