const Staff = require('../models/Staff');
const bcrypt = require('bcryptjs');

/**
 * Initialize default admin account on server startup if it doesn't exist
 * Also handles migration from old "owner" role to "admin" role
 */
const initializeAdmin = async () => {
  try {
    // Check if any admin exists
    const existingAdmin = await Staff.findOne({ role: 'admin' });

    if (existingAdmin) {
      console.log('✅ Admin account exists');
      return;
    }

    // Check for old "owner" role and migrate
    const oldOwner = await Staff.findOne({ role: 'owner' });
    
    if (oldOwner) {
      console.log('⚙️  Migrating "owner" role to "admin"...');
      oldOwner.role = 'admin';
      await oldOwner.save();
      console.log('✅ Migrated owner account to admin role');
      console.log(`   Username: ${oldOwner.username}`);
      return;
    }

    // Create default admin if none exists
    const defaultAdmin = {
      username: process.env.ADMIN_USERNAME || 'admin',
      email: process.env.ADMIN_EMAIL || 'admin@ihpms.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@123456',
      firstName: 'System',
      lastName: 'Admin',
      phone: process.env.ADMIN_PHONE || '1234567890',
      role: 'admin',
      isActive: true
    };

    // Check if username or phone already exists
    const conflictingUser = await Staff.findOne({
      $or: [
        { username: defaultAdmin.username },
        { phone: defaultAdmin.phone }
      ]
    });

    if (conflictingUser) {
      console.log('⚠️  Cannot create default admin account:');
      console.log(`   User with username "${conflictingUser.username}" or phone "${conflictingUser.phone}" already exists`);
      console.log('   Please run: npm run migrate-to-admin');
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultAdmin.password, salt);

    // Create admin (use both password fields for compatibility)
    await Staff.create({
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

    console.log('\n🔐 Default admin account created');
    console.log('═══════════════════════════════════════════');
    console.log('   Username:', defaultAdmin.username);
    console.log('   Password:', defaultAdmin.password);
    console.log('═══════════════════════════════════════════');
    console.log('⚠️  Change the password after first login!\n');

  } catch (error) {
    console.error('❌ Error initializing admin account:', error.message);
    if (error.code === 11000) {
      console.log('💡 Tip: Run "npm run migrate-to-admin" to migrate existing accounts');
    }
  }
};

module.exports = { initializeAdmin };
