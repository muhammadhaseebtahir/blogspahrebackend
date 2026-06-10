const express = require('express');
const users = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const upload = require('../middleware/upload.middleware');
const router = express.Router();

router.get('/saved-blogs', protect, authorize('user'), users.getSavedBlogs);
router.post('/save-blog/:blogId', protect, authorize('user'), users.toggleSaveBlog);
router.get('/liked-blogs', protect, authorize('user'), users.getLikedBlogs);
router.get('/comments', protect, authorize('user'), users.getMyComments);
router.put('/profile', protect, upload.single('avatar'), users.updateProfile);
router.put('/change-password', protect, users.changePassword);

module.exports = router;
