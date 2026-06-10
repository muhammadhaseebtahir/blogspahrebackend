const Blog = require('../models/Blog');
const asyncHandler = require('../utils/asyncHandler');

exports.getStats = asyncHandler(async (req, res) => {
  const blogs = await Blog.find({ author: req.user._id });
  const stats = blogs.reduce((acc, blog) => {
    acc.totalLikes += blog.likeCount;
    acc.totalComments += blog.commentCount;
    acc.totalViews += blog.views;
    return acc;
  }, { totalBlogs: blogs.length, totalLikes: 0, totalComments: 0, totalViews: 0 });
  res.json({ success: true, stats });
});

exports.getBlogs = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const filter = { author: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const totalBlogs = await Blog.countDocuments(filter);
  const blogs = await Blog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  res.json({ success: true, blogs, totalPages: Math.ceil(totalBlogs / limit), currentPage: page, totalBlogs });
});
