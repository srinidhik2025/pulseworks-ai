import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import User from '../models/User.js';

dotenv.config();

async function createAdmin() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be set');
  }

  if (!name || name.length < 2 || name.length > 50) {
    throw new Error('ADMIN_NAME must contain 2 to 50 characters');
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address');
  }

  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new Error('ADMIN_PASSWORD must be 8 to 72 bytes long');
  }

  await mongoose.connect(process.env.MONGO_URI);

  if (await User.exists({ role: 'admin' })) {
    throw new Error('An admin account already exists');
  }

  const existingUser = await User.findOne({ email }).select('+password');

  if (existingUser) {
    if (!(await bcrypt.compare(password, existingUser.password))) {
      throw new Error(
        'The existing account password does not match ADMIN_PASSWORD'
      );
    }

    existingUser.role = 'admin';
    await existingUser.save();
    console.log(`Promoted ${email} to admin`);
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  await User.create({
    name,
    email,
    password: hashedPassword,
    role: 'admin'
  });

  console.log(`Created admin account for ${email}`);
}

try {
  await createAdmin();
} catch (error) {
  console.error(`Admin bootstrap failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
