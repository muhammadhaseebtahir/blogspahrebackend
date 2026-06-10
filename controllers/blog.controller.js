const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');
const stripHtml = require('../utils/stripHtml');
const readTime = require('../utils/readTime');
const uploadToCloudinary = require('../utils/uploadToCloudinary');
const { detectCategory } = require('../services/ml.service');

const uniqueSlug = async (title, ignoreId = null) => {
  const base = slugify(title) || `blog-${Date.now()}`;
  let slug = base;
  let counter = 2;
  while (await Blog.exists({ slug, ...(ignoreId ? { _id: { $ne: ignoreId } } : {}) })) slug = `${base}-${counter++}`;
  return slug;
};

const buildData = async (req, blog = null) => {
  const data = {};
  if (req.body.title !== undefined) {
    data.title = req.body.title;
    data.slug = await uniqueSlug(req.body.title, blog?._id);
  }
  if (req.body.content !== undefined) {
    data.content = req.body.content;
    data.excerpt = stripHtml(req.body.content).slice(0, 150);
    data.readTime = readTime(req.body.content);
  }
  if (req.body.tags !== undefined) data.tags = Array.isArray(req.body.tags) ? req.body.tags : String(req.body.tags).split(',').map((t) => t.trim()).filter(Boolean);
  if (req.body.status !== undefined) data.status = req.body.status;
  if (req.body.coverImage !== undefined) data.coverImage = req.body.coverImage;
  if (req.file) data.coverImage = await uploadToCloudinary(req.file.buffer, 'blog-covers');
  return data;
};

const canManage = (user, blog) => user.role === 'admin' || String(blog.author) === String(user._id);

exports.getBlogs = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const filter = { status: 'published' };
  if (req.query.search) filter.title = { $regex: req.query.search, $options: 'i' };
  if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;

  const totalBlogs = await Blog.countDocuments(filter);
  const blogs = await Blog.find(filter)
    .populate('author', 'name avatar')
    .sort(req.query.sort === 'trending' ? { likeCount: -1, views: -1 } : { createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ success: true, blogs, totalPages: Math.ceil(totalBlogs / limit), currentPage: page, totalBlogs });
});

exports.getBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await Blog.findOneAndUpdate({ slug: req.params.slug, status: 'published' }, { $inc: { views: 1 } }, { new: true }).populate('author', 'name avatar');
  if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });
  res.json({ success: true, blog });
});

exports.createBlog = asyncHandler(async (req, res) => {
  if (!req.body.title || !req.body.content) return res.status(400).json({ success: false, message: 'Title and content are required' });
  const blog = await Blog.create({ ...(await buildData(req)), author: req.user._id });
  if (blog.status === 'published') {
    blog.category = await detectCategory(blog.content);
    await blog.save();
  }
  await ActivityLog.create({ event: `New blog posted by ${req.user.name}`, eventType: 'blog', actor: req.user._id, targetId: blog._id });
  res.status(201).json({ success: true, message: 'Blog created successfully', blog });
});

exports.updateBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });
  if (!canManage(req.user, blog)) return res.status(403).json({ success: false, message: 'Not allowed to update this blog' });
  Object.assign(blog, await buildData(req, blog));
  if ((req.body.content !== undefined || req.body.status === 'published') && blog.status === 'published') blog.category = await detectCategory(blog.content);
  await blog.save();
  res.json({ success: true, message: 'Blog updated successfully', blog });
});

exports.deleteBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });
  if (!canManage(req.user, blog)) return res.status(403).json({ success: false, message: 'Not allowed to delete this blog' });
  await Comment.deleteMany({ blog: blog._id });
  await Like.deleteMany({ blog: blog._id });
  await blog.deleteOne();
  await ActivityLog.create({ event: `Blog deleted: ${blog.title}`, eventType: 'blog', actor: req.user._id, targetId: blog._id });
  res.json({ success: true, message: 'Blog deleted successfully' });
});

exports.toggleLike = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });
  const existing = await Like.findOne({ blog: blog._id, user: req.user._id });
  if (existing) {
    await existing.deleteOne();
    await Blog.updateOne({ _id: blog._id }, { $inc: { likeCount: -1 } });
  } else {
    await Like.create({ blog: blog._id, user: req.user._id });
    await Blog.updateOne({ _id: blog._id }, { $inc: { likeCount: 1 } });
  }
  const updated = await Blog.findById(blog._id).select('likeCount');
  res.json({ success: true, liked: !existing, likeCount: Math.max(updated.likeCount, 0) });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  if (!req.body.category) return res.status(400).json({ success: false, message: 'Category is required' });
  const blog = await Blog.findByIdAndUpdate(req.params.id, { category: req.body.category }, { new: true });
  if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });
  res.json({ success: true, message: 'Category updated', category: blog.category });
});
