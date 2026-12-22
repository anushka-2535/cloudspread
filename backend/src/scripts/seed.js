require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');

(async () => {
  try {
    await connectDB();
    const email = process.env.SEED_ADMIN_EMAIL;
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!email || !password) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD');
    if (password.length < 12) throw new Error('Seed admin password must be at least 12 characters');
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (!existing) {
      await User.create({ name: 'CloudSpend Admin', email, password: await bcrypt.hash(password, 12), role: 'Admin', active: true });
      console.log(`Created initial admin: ${email}`);
    } else {
      console.log('Admin account already exists');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
})();
