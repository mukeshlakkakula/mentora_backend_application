// scripts/test-student-api.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import authService from '../src/modules/auth/auth.service.js';
import studentService from '../src/modules/students/student.service.js';

const testStudentAPI = async () => {
  try {
    await connectDB();

    console.log('🧪 Testing Student API with fixes...\n');

    // Create a test parent
    const parentData = {
      email: 'test.studentapi@example.com',
      password: 'password123',
      role: 'parent',
      profile: {
        name: 'Student API Test Parent'
      }
    };

    console.log('Creating test parent...');
    const parent = await authService.signup(parentData);
    console.log('✅ Parent created with role:', parent.user.role);
    console.log('Parent ID:', parent.user._id);
    console.log('');

    // Create a test student
    console.log('Creating test student...');
    const studentData = {
      name: 'Test Student',
      grade: '5th',
      age: 10,
      school: 'Test School',
      interests: ['Reading', 'Math'],
      learningGoals: 'Learn programming'
    };

    const student = await studentService.createStudent(parent.user._id, studentData);
    console.log('✅ Student created:', student.name);
    console.log('Student ID:', student._id);
    console.log('');

    // Get all students
    console.log('Getting all students...');
    const students = await studentService.getParentStudents(parent.user._id, {
      page: 1,
      limit: 10,
      includeInactive: false
    });
    console.log(`✅ Found ${students.students.length} students`);
    console.log('');

    // Get student by ID
    console.log('Getting student by ID...');
    const retrievedStudent = await studentService.getStudentById(student._id, parent.user._id);
    console.log('✅ Retrieved student:', retrievedStudent.name);
    console.log('');

    console.log('🎉 All tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
  }
};

testStudentAPI();