const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const asyncHandler = require('../utils/asyncHandler');

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  isBlocked: user.isBlocked
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'user' } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
  if (!['user', 'poster'].includes(role)) return res.status(400).json({ success: false, message: 'Invalid registration role' });
  if (await User.findOne({ email })) return res.status(400).json({ success: false, message: 'Email already exists' });

  const user = await User.create({ name, email, password, role });
  res.status(201).json({ success: true, message: 'Account created successfully', token: generateToken(user._id), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) return res.status(401).json({ success: false, message: 'Invalid email or password' });
  if (user.isBlocked) return res.status(403).json({ success: false, message: 'Your account has been blocked.' });

  res.json({ success: true, token: generateToken(user._id), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => res.json({ success: true, user: req.user }));
