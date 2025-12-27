const mongoose = require('mongoose');
const Staff = require('../models/Staff');
require('dotenv').config();

const updateAdminName = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    // Find admin account
    const admin = await Staff.findOne({ role: 'admin' });

    if (!admin) {
      console.log('❌ No admin account found');
      process.exit(1);
    }

    console.log('📋 Current Admin:');
    console.log('   Username:', admin.username);
    console.log('   Name:', admin.name);
    console.log('   FirstName:', admin.firstName);
    console.log('   LastName:', admin.lastName);

    // Update firstName and lastName if they don't exist
    if (!admin.firstName || !admin.lastName) {
      // Split name or use defaults
      if (admin.name) {
        const nameParts = admin.name.split(' ');
        admin.firstName = nameParts[0] || 'Admin';
        admin.lastName = nameParts.slice(1).join(' ') || 'User';
      } else {
        admin.firstName = 'System';
        admin.lastName = 'Owner';
      }

      // Also update the name field for consistency
      admin.name = `${admin.firstName} ${admin.lastName}`;

      await admin.save();

      console.log('\n✅ Admin name updated successfully!');
      console.log('   FirstName:', admin.firstName);
      console.log('   LastName:', admin.lastName);
      console.log('   Full Name:', admin.name);
    } else {
      console.log('\n✅ Admin already has firstName and lastName');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

updateAdminName();
