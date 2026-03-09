// scripts/create-test-user.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import authService from '../src/modules/auth/auth.service.js';

const createTestUser = async () => {
  try {
    await connectDB();

    console.log('👤 Creating test parent user...\n');

    const parentData = {
      email: 'test.parent.new@example.com',
      password: 'password123',
      role: 'parent',
      profile: {
        name: 'New Test Parent',
        phone: '+1234567890'
      }
    };

    const result = await authService.signup(parentData);
    
    console.log('✅ Test parent created successfully!');
    console.log('Email:', result.user.email);
    console.log('Role:', result.user.role);
    console.log('Access Token:', result.tokens.accessToken);
    console.log('\nUse this token to test student endpoints.\n');

    console.log('👤 Creating test mentor user...\n');

    const mentorData = {
      email: 'test.mentor.new@example.com',
      password: 'password123',
      role: 'mentor',
      profile: {
        name: 'New Test Mentor',
        bio: 'Experienced tutor'
      }
    };

    const mentorResult = await authService.signup(mentorData);
    
    console.log('✅ Test mentor created successfully!');
    console.log('Email:', mentorResult.user.email);
    console.log('Role:', mentorResult.user.role);
    console.log('Access Token:', mentorResult.tokens.accessToken);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.connection.close();
  }
};

createTestUser();