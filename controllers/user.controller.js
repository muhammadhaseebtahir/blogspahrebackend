const User = require('../models/User');
const Blog = require('../models/Blog');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const asyncHandler = require('../utils/asyncHandler');
const uploadToCloudinary = require('../utils/uploadToCloudinary');

exports.getSavedBlogs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({ path: 'savedBlogs', match: { status: 'published' }, populate: { path: 'author', select: 'name avatar' } });
  res.json({ success: true, blogs: user.savedBlogs });
});

exports.toggleSaveBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.blogId);
  if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });
  const user = await User.findById(req.user._id);
  const saved = user.savedBlogs.some((id) => String(id) === String(blog._id));
  await User.updateOne({ _id: user._id }, saved ? { $pull: { savedBlogs: blog._id } } : { $addToSet: { savedBlogs: blog._id } });
  res.json({ success: true, saved: !saved });
});

exports.getLikedBlogs = asyncHandler(async (req, res) => {
  const likes = await Like.find({ user: req.user._id }).populate({ path: 'blog', match: { status: 'published' }, populate: { path: 'author', select: 'name avatar' } });
  res.json({ success: true, blogs: likes.map((like) => like.blog).filter(Boolean) });
});

exports.getMyComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ author: req.user._id }).populate('blog', 'title slug').sort({ createdAt: -1 });
  res.json({ success: true, comments });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.name) update.name = req.body.name;
  if (req.file) update.avatar = await uploadToCloudinary(req.file.buffer, 'avatars');
  const user = await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true }).select('-password');
  res.json({ success: true, message: 'Profile updated', user });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Current and new password are required' });
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully' });
});
