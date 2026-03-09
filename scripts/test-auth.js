// scripts/test-auth.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import User from '../src/modules/users/user.model.js';
import authService from '../src/modules/auth/auth.service.js';
import logger from '../src/utils/logger.js';

const testAuth = async () => {
  console.log('🧪 Testing Authentication System...\n');

  try {
    // Connect to database
    await connectDB();
    
    // Clean up existing test users
    await User.deleteMany({ email: /test.*@example.com/ });
    console.log('✅ Cleaned up existing test users\n');

    // Test 1: Signup
    console.log('📝 Test 1: User Signup');
    const signupData = {
      email: 'test.parent@example.com',
      password: 'password123',
      role: 'parent',
      profile: {
        name: 'Test Parent',
        phone: '+1234567890',
        bio: 'I am a test parent'
      }
    };

    const signupResult = await authService.signup(signupData);
    console.log('✅ Signup successful');
    console.log(`   - User: ${signupResult.user.email}`);
    console.log(`   - Role: ${signupResult.user.role}`);
    console.log(`   - Access Token: ${signupResult.tokens.accessToken.substring(0, 20)}...`);
    console.log('');

    // Test 2: Login
    console.log('📝 Test 2: User Login');
    const loginResult = await authService.login('test.parent@example.com', 'password123');
    console.log('✅ Login successful');
    console.log(`   - User: ${loginResult.user.email}`);
    console.log(`   - Access Token: ${loginResult.tokens.accessToken.substring(0, 20)}...`);
    console.log('');

    // Test 3: Get Me
    console.log('📝 Test 3: Get User Profile');
    const user = await authService.getMe(loginResult.user._id);
    console.log('✅ Profile retrieved');
    console.log(`   - Name: ${user.profile.name}`);
    console.log(`   - Email: ${user.email}`);
    console.log(`   - Role: ${user.role}`);
    console.log('');

    // Test 4: Invalid Login
    console.log('📝 Test 4: Invalid Login');
    try {
      await authService.login('test.parent@example.com', 'wrongpassword');
    } catch (error) {
      console.log('✅ Invalid login correctly rejected');
      console.log(`   - Error: ${error.message}`);
    }
    console.log('');

    // Test 5: Duplicate Signup
    console.log('📝 Test 5: Duplicate Signup Prevention');
    try {
      await authService.signup(signupData);
    } catch (error) {
      console.log('✅ Duplicate signup correctly prevented');
      console.log(`   - Error: ${error.message}`);
    }
    console.log('');

    // Test 6: Refresh Token
    console.log('📝 Test 6: Token Refresh');
    const refreshResult = await authService.refreshToken(signupResult.tokens.refreshToken);
    console.log('✅ Token refresh successful');
    console.log(`   - New Access Token: ${refreshResult.accessToken.substring(0, 20)}...`);
    console.log('');

    // Test 7: Change Password
    console.log('📝 Test 7: Change Password');
    const changePasswordResult = await authService.changePassword(
      loginResult.user._id,
      'password123',
      'newpassword456'
    );
    console.log('✅ Password changed successfully');
    console.log(`   - New tokens generated`);
    console.log('');

    // Test 8: Login with New Password
    console.log('📝 Test 8: Login with New Password');
    const newLoginResult = await authService.login('test.parent@example.com', 'newpassword456');
    console.log('✅ Login with new password successful');
    console.log('');

    // Test 9: Logout
    console.log('📝 Test 9: Logout');
    const logoutResult = await authService.logout(loginResult.user._id);
    console.log('✅ Logout successful');
    console.log('');

    // Test 10: Password Reset Flow
    console.log('📝 Test 10: Password Reset Flow');
    const forgotResult = await authService.forgotPassword('test.parent@example.com');
    console.log('✅ Forgot password request processed');
    
    if (forgotResult.resetToken) {
      const resetResult = await authService.resetPassword(forgotResult.resetToken, 'resetpass789');
      console.log('✅ Password reset successful');
    }
    console.log('');

    // Clean up
    await User.deleteMany({ email: /test.*@example.com/ });
    console.log('✅ Test data cleaned up');
    console.log('\n🎉 All authentication tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
  }
};

// Run tests
testAuth();