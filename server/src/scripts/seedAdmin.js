import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const [, , rawEmail, rawPassword, ...nameParts] = process.argv;

if (!rawEmail) {
  console.error(
    'Usage: node src/scripts/seedAdmin.js <email> [password-if-new] [Full Name]'
  );
  process.exit(1);
}

const email = rawEmail.trim().toLowerCase();

const run = async () => {
  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    existing.isVerified = true;
    await existing.save();
    console.log(`Promoted existing user ${email} to admin.`);
    return;
  }

  if (!rawPassword || rawPassword.length < 6) {
    console.error(
      `User ${email} does not exist yet. Provide a password (min 6 chars) to create a new admin.`
    );
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);
  const name = nameParts.join(' ').trim() || 'Placement Admin';

  await User.create({
    name,
    email,
    passwordHash,
    role: 'admin',
    authProvider: 'local',
    isVerified: true,
  });

  console.log(`Created new admin account: ${email}`);
};

run()
  .catch((error) => {
    console.error('Failed to seed admin:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
