import request from 'supertest';
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import app from '../src/app.js';
import User from '../src/modules/users/user.model.js';

const testLoginAPI = async () => {
    try {
        await connectDB();

        // Create user fresh
        await User.deleteMany({ email: 'api.test@example.com' });

        const signupData = {
            email: 'api.test@example.com',
            password: 'Mentor123!',
            role: 'mentor',
            profile: {
                name: 'API TestUser'
            }
        };

        console.log('Testing Signup...');
        const resSignup = await request(app)
            .post('/api/auth/signup')
            .send(signupData);

        console.log(`Signup Status: ${resSignup.status}`);
        console.log(`Signup Response:`, resSignup.body);

        console.log('\nTesting Login...');
        const loginData = {
            email: 'api.test@example.com',
            password: 'Mentor123!'
        };

        const resLogin = await request(app)
            .post('/api/auth/login')
            .send(loginData);

        console.log(`Login Status: ${resLogin.status}`);
        console.log(`Login Response:`, resLogin.body);

        console.log('\nTesting Login with raw credentials...');
        const resLogin2 = await request(app)
            .post('/api/auth/login')
            .send(`{"email":"api.test@example.com","password":"Mentor123!"}`)
            .set('Content-Type', 'application/json');

        console.log(`Login 2 Status: ${resLogin2.status}`);
        console.log(`Login 2 Response:`, resLogin2.body);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        mongoose.connection.close();
    }
};

testLoginAPI();
