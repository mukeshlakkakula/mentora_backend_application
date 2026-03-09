// scripts/fix-user-roles.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import User from '../src/modules/users/user.model.js';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const fixUserRoles = async () => {
  try {
    await connectDB();

    console.log('🔧 User Role Fix Tool\n');

    const users = await User.find({});
    
    console.log('Current users:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} - Current role: ${user.role}`);
    });

    console.log('\n');

    const askQuestion = (query) => {
      return new Promise(resolve => rl.question(query, resolve));
    };

    for (const user of users) {
      const answer = await askQuestion(`Fix role for ${user.email}? Current: ${user.role} (y/n): `);
      
      if (answer.toLowerCase() === 'y') {
        const newRole = await askQuestion('Enter new role (parent/mentor): ');
        
        if (newRole === 'parent' || newRole === 'mentor') {
          user.role = newRole;
          await user.save();
          console.log(`✅ Updated ${user.email} to role: ${newRole}\n`);
        } else {
          console.log('❌ Invalid role. Skipping.\n');
        }
      }
    }

    console.log('\n✅ Role fixes completed');

    // Show updated users
    const updatedUsers = await User.find({});
    console.log('\nUpdated user list:');
    updatedUsers.forEach(user => {
      console.log(`- ${user.email}: ${user.role}`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    rl.close();
    await mongoose.connection.close();
  }
};

fixUserRoles();