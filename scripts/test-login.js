import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import authService from '../src/modules/auth/auth.service.js';
import User from '../src/modules/users/user.model.js';
import userRepository from '../src/modules/users/user.repository.js';

const testLogin = async () => {
    try {
        await connectDB();
        const email = 'mentor.sarahjahf@example.com';
        const password = 'Mentor123!';

        // Check if user exists
        const userExists = await userRepository.findByEmail(email);
        console.log("User exists:", !!userExists);

        // Check findByEmailWithPassword
        const userWithPassword = await userRepository.findByEmailWithPassword(email);
        console.log("User with password found:", !!userWithPassword);

        if (userWithPassword) {
            console.log("User password hash exists:", !!userWithPassword.password);
            const isPasswordValid = await userWithPassword.comparePassword(password);
            console.log("Is password valid:", isPasswordValid);
        }
    } catch (error) {
        console.error("Error:", error);
    } finally {
        mongoose.connection.close();
    }
};

testLogin();
