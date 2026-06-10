const dotenv = require('dotenv');
const connectDB = require('../config/db');
const User = require('../models/User');

dotenv.config();

const run = async () => {
  await connectDB();
  const name = process.env.ADMIN_NAME || 'Super Admin';
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before running seed:admin');
  if (await User.findOne({ email })) {
    console.log('Admin already exists');
    process.exit(0);
  }
  await User.create({ name, email, password, role: 'admin' });
  console.log('Admin created successfully');
  process.exit(0);
};

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
