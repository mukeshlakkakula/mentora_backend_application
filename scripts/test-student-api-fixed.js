// scripts/test-student-api-fixed.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import authService from '../src/modules/auth/auth.service.js';
import studentService from '../src/modules/students/student.service.js';
import User from '../src/modules/users/user.model.js';
import Student from '../src/modules/students/student.model.js';

const testStudentAPI = async () => {
  console.log('🧪 Testing Student API with fixes...\n');

  try {
    await connectDB();
    
    // Clean up existing test data
    await User.deleteMany({ email: 'test.studentapi@example.com' });
    await Student.deleteMany({});
    console.log('✅ Cleaned up existing test data\n');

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
    console.log('Students:', students.students.map(s => ({ id: s._id, name: s.name })));
    console.log('');

    // Get student by ID
    console.log('Getting student by ID...');
    const retrievedStudent = await studentService.getStudentById(student._id, parent.user._id);
    console.log('✅ Retrieved student:', retrievedStudent.name);
    console.log('Student details:', {
      name: retrievedStudent.name,
      grade: retrievedStudent.grade,
      age: retrievedStudent.age,
      school: retrievedStudent.school
    });
    console.log('');

    // Update student
    console.log('Updating student...');
    const updateData = {
      grade: '6th',
      interests: ['Reading', 'Math', 'Science']
    };
    const updatedStudent = await studentService.updateStudent(student._id, parent.user._id, updateData);
    console.log('✅ Student updated - New grade:', updatedStudent.grade);
    console.log('');

    // Get stats
    console.log('Getting parent stats...');
    const stats = await studentService.getParentStats(parent.user._id);
    console.log('✅ Stats:', stats);
    console.log('');

    // Delete student (soft delete)
    console.log('Soft deleting student...');
    await studentService.deleteStudent(student._id, parent.user._id);
    console.log('✅ Student soft deleted');
    
    // Try to get deleted student (should fail)
    console.log('Trying to get deleted student...');
    try {
      await studentService.getStudentById(student._id, parent.user._id);
      console.log('❌ Should have failed!');
    } catch (error) {
      console.log('✅ Correctly rejected - Student not found');
    }
    console.log('');

    console.log('🎉 All tests passed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
  } finally {
    await mongoose.connection.close();
  }
};

// Run the test
testStudentAPI();