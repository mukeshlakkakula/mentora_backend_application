// scripts/check-user-role.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import User from '../src/modules/users/user.model.js';
import authService from '../src/modules/auth/auth.service.js';

const checkUserRoles = async () => {
  try {
    await connectDB();

    console.log('🔍 Checking all users in database:\n');

    const users = await User.find({}).select('+password');
    
    if (users.length === 0) {
      console.log('No users found in database');
    } else {
      users.forEach(user => {
        console.log(`User: ${user.email}`);
        console.log(`  Role: ${user.role}`);
        console.log(`  Name: ${user.profile?.name}`);
        console.log(`  Active: ${user.isActive}`);
        console.log(`  Created: ${user.createdAt}`);
        console.log('---');
      });
    }

    console.log('\n🔑 Testing login for each user:\n');

    for (const user of users) {
      try {
        // Try to login with password (assuming all test users have password 'password123')
        const loginResult = await authService.login(user.email, 'password123');
        console.log(`✅ Login successful for ${user.email}`);
        console.log(`   Token role: ${loginResult.user.role}`);
        console.log('');
      } catch (error) {
        console.log(`❌ Login failed for ${user.email}: ${error.message}`);
        console.log('');
      }
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.connection.close();
  }
};

checkUserRoles();