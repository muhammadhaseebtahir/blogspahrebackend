const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');
const { moderateComment } = require('../services/ml.service');

exports.getComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ blog: req.params.blogId, isApproved: true }).populate('author', 'name avatar').sort({ createdAt: -1 });
  res.json({ success: true, comments });
});

exports.createComment = asyncHandler(async (req, res) => {
  const { blogId, text } = req.body;
  if (!blogId || !text) return res.status(400).json({ success: false, message: 'Blog ID and comment text are required' });
  const blog = await Blog.findById(blogId);
  if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });

  if ((await moderateComment(text)) === 'inappropriate') {
    await ActivityLog.create({ event: `Inappropriate comment auto-removed on blog "${blog.title}"`, eventType: 'moderation', actor: req.user._id, targetId: blog._id });
    return res.status(400).json({ success: false, message: 'Your comment was flagged as inappropriate and could not be posted.' });
  }

  const comment = await Comment.create({ blog: blog._id, author: req.user._id, text });
  await Blog.updateOne({ _id: blog._id }, { $inc: { commentCount: 1 } });
  await comment.populate('author', 'name avatar');
  res.status(201).json({ success: true, message: 'Comment posted', comment });
});

exports.deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
  if (String(comment.author) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Not allowed to delete this comment' });
  await comment.deleteOne();
  await Blog.updateOne({ _id: comment.blog }, { $inc: { commentCount: -1 } });
  res.json({ success: true, message: 'Comment deleted' });
});
