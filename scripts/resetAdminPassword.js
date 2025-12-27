const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const Staff = require('../models/Staff');

/**
 * Reset admin password
 */
const resetAdminPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find admin user
    const admin = await Staff.findOne({ role: 'admin' });

    if (!admin) {
      console.log('\n❌ No admin user found.');
      console.log('   Please create an admin account first.\n');
      process.exit(1);
    }

    console.log('\n📋 Admin user found:');
    console.log(`   Username: ${admin.username}`);
    console.log(`   Email: ${admin.email}`);

    // New password
    const newPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    admin.password = hashedPassword;
    admin.passwordHash = hashedPassword;
    await admin.save();

    console.log('\n✅ Admin password reset successfully!');
    console.log('═══════════════════════════════════════════');
    console.log('📋 NEW ADMIN CREDENTIALS:');
    console.log('═══════════════════════════════════════════');
    console.log('   Username:', admin.username);
    console.log('   Password:', newPassword);
    console.log('═══════════════════════════════════════════');
    console.log('⚠️  Change this password after login!\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error resetting password:', error.message);
    process.exit(1);
  }
};

resetAdminPassword();
