const User = require('../models/User');
const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');

exports.getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalPosters, totalBlogs, totalComments, removedComments] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'poster' }),
    Blog.countDocuments(),
    Comment.countDocuments(),
    ActivityLog.countDocuments({ eventType: 'moderation' })
  ]);
  res.json({ success: true, stats: { totalUsers, totalPosters, totalBlogs, totalComments, removedComments, activeSessions: 0 } });
});

exports.getActivityFeed = asyncHandler(async (req, res) => {
  const activities = await ActivityLog.find().sort({ createdAt: -1 }).limit(20).populate('actor', 'name role');
  res.json({ success: true, activities });
});

exports.getChartData = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const [blogsPerDay, categoryDistribution] = await Promise.all([
    Blog.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } }
    ]),
    Blog.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $project: { _id: 0, category: '$_id', count: 1 } },
      { $sort: { count: -1 } }
    ])
  ]);
  res.json({ success: true, blogsPerDay, categoryDistribution });
});

exports.getPosters = asyncHandler(async (req, res) => {
  const filter = { role: 'poster' };
  if (req.query.search) filter.$or = [{ name: { $regex: req.query.search, $options: 'i' } }, { email: { $regex: req.query.search, $options: 'i' } }];
  const posters = await User.find(filter).select('-password').sort({ createdAt: -1 });
  res.json({ success: true, posters });
});

exports.createPoster = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
  if (await User.findOne({ email })) return res.status(400).json({ success: false, message: 'Email already exists' });
  const poster = await User.create({ name, email, password, role: 'poster' });
  const publicPoster = poster.toObject();
  delete publicPoster.password;
  await ActivityLog.create({ event: `Poster account created: ${poster.name}`, eventType: 'user', actor: req.user._id, targetId: poster._id });
  res.status(201).json({ success: true, message: 'Poster created', poster: publicPoster });
});

exports.toggleBlockPoster = asyncHandler(async (req, res) => {
  const poster = await User.findOne({ _id: req.params.id, role: 'poster' });
  if (!poster) return res.status(404).json({ success: false, message: 'Poster not found' });
  poster.isBlocked = !poster.isBlocked;
  await poster.save();
  await ActivityLog.create({ event: `${poster.isBlocked ? 'Blocked' : 'Unblocked'} poster: ${poster.name}`, eventType: 'user', actor: req.user._id, targetId: poster._id });
  res.json({ success: true, message: poster.isBlocked ? 'Poster blocked' : 'Poster unblocked', isBlocked: poster.isBlocked });
});

exports.deletePoster = asyncHandler(async (req, res) => {
  const poster = await User.findOne({ _id: req.params.id, role: 'poster' });
  if (!poster) return res.status(404).json({ success: false, message: 'Poster not found' });
  const blogs = await Blog.find({ author: poster._id }).select('_id');
  const blogIds = blogs.map((blog) => blog._id);
  await Comment.deleteMany({ blog: { $in: blogIds } });
  await Like.deleteMany({ blog: { $in: blogIds } });
  await Blog.deleteMany({ _id: { $in: blogIds } });
  await poster.deleteOne();
  await ActivityLog.create({ event: `Poster deleted: ${poster.name}`, eventType: 'user', actor: req.user._id, targetId: poster._id });
  res.json({ success: true, message: 'Poster and content deleted' });
});

exports.getBlogs = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.title = { $regex: req.query.search, $options: 'i' };
  const totalBlogs = await Blog.countDocuments(filter);
  const blogs = await Blog.find(filter).populate('author', 'name avatar email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  res.json({ success: true, blogs, totalPages: Math.ceil(totalBlogs / limit), currentPage: page, totalBlogs });
});

exports.getModerationLog = asyncHandler(async (req, res) => {
  const logs = await ActivityLog.find({ eventType: 'moderation' }).sort({ createdAt: -1 }).populate('actor', 'name email');
  res.json({ success: true, logs });
});
