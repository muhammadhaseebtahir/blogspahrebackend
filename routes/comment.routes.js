const express = require('express');
const comments = require('../controllers/comment.controller');
const { protect } = require('../middleware/auth.middleware');
const router = express.Router();

router.get('/:blogId', comments.getComments);
router.post('/', protect, comments.createComment);
router.delete('/:id', protect, comments.deleteComment);

module.exports = router;
