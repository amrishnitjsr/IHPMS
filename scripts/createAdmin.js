const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import Staff model
const Staff = require('../models/Staff');

/**
 * Create default admin account if it doesn't exist
 */
const createDefaultAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await Staff.findOne({ role: 'admin' });

    if (existingAdmin) {
      console.log('ℹ️  Admin account already exists');
      console.log('   Username:', existingAdmin.username);
      console.log('   Email:', existingAdmin.email);
      process.exit(0);
    }

    // Default admin credentials
    const defaultAdmin = {
      username: process.env.ADMIN_USERNAME || 'admin',
      email: process.env.ADMIN_EMAIL || 'admin@ihpms.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@123456',
      firstName: 'System',
      lastName: 'Admin',
      phone: process.env.ADMIN_PHONE || '1234567890',  // 10 digits only
      role: 'admin',
      isActive: true
    };

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultAdmin.password, salt);

    // Create admin (use both password fields for compatibility)
    const admin = await Staff.create({
      username: defaultAdmin.username,
      email: defaultAdmin.email,
      password: hashedPassword,
      passwordHash: hashedPassword,
      firstName: defaultAdmin.firstName,
      lastName: defaultAdmin.lastName,
      name: `${defaultAdmin.firstName} ${defaultAdmin.lastName}`,
      phone: defaultAdmin.phone,
      role: defaultAdmin.role,
      isActive: defaultAdmin.isActive
    });

    console.log('\n✅ Default admin account created successfully!');
    console.log('═══════════════════════════════════════════');
    console.log('📋 ADMIN CREDENTIALS (Save these securely):');
    console.log('═══════════════════════════════════════════');
    console.log('   Username:', defaultAdmin.username);
    console.log('   Email:', defaultAdmin.email);
    console.log('   Password:', defaultAdmin.password);
    console.log('═══════════════════════════════════════════');
    console.log('⚠️  IMPORTANT: Change the password after first login!');
    console.log('═══════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin account:', error.message);
    process.exit(1);
  }
};

// Run the function
createDefaultAdmin();
