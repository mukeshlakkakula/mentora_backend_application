// scripts/test-phase3.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import User from '../src/modules/users/user.model.js';
import Student from '../src/modules/students/student.model.js';
import Lesson from '../src/modules/lessons/lesson.model.js';
import authService from '../src/modules/auth/auth.service.js';
import studentService from '../src/modules/students/student.service.js';
import lessonService from '../src/modules/lessons/lesson.service.js';
import logger from '../src/utils/logger.js';

const testPhase3 = async () => {
  console.log('🧪 Testing Phase 3: Student & Lesson Management...\n');

  try {
    // Connect to database
    await connectDB();
    
    // Clean up test data
    await User.deleteMany({ email: /test.*@example.com/ });
    await Student.deleteMany({});
    await Lesson.deleteMany({});
    console.log('✅ Cleaned up existing test data\n');

    // Test Data
    let parentUser, mentorUser, student1, student2, lesson1, lesson2;

    // ===========================================
    // PART 1: Create Test Users
    // ===========================================
    console.log('📝 PART 1: Creating Test Users');

    // Create parent
    const parentData = {
      email: 'test.parent@example.com',
      password: 'password123',
      role: 'parent',
      profile: {
        name: 'Test Parent',
        phone: '+1234567890'
      }
    };
    const parent = await authService.signup(parentData);
    parentUser = parent.user;
    console.log('✅ Parent created:', parentUser.email);

    // Create mentor
    const mentorData = {
      email: 'test.mentor@example.com',
      password: 'password123',
      role: 'mentor',
      profile: {
        name: 'Test Mentor',
        bio: 'Experienced math tutor'
      }
    };
    const mentor = await authService.signup(mentorData);
    mentorUser = mentor.user;
    console.log('✅ Mentor created:', mentorUser.email);
    console.log('');

    // ===========================================
    // PART 2: Student Management Tests
    // ===========================================
    console.log('📝 PART 2: Testing Student Management');

    // Test 2.1: Create students
    console.log('  Test 2.1: Creating students...');
    
    const studentData1 = {
      name: 'Johnny Test',
      grade: '5th',
      age: 10,
      school: 'Springfield Elementary',
      interests: ['Math', 'Science'],
      learningGoals: 'Improve math skills',
      emergencyContact: {
        name: 'Jane Test',
        relationship: 'Mother',
        phone: '+1234567890'
      }
    };

    const studentData2 = {
      name: 'Sally Test',
      grade: '3rd',
      age: 8,
      school: 'Springfield Elementary',
      interests: ['Reading', 'Art'],
      learningGoals: 'Develop reading comprehension'
    };

    student1 = await studentService.createStudent(parentUser._id, studentData1);
    console.log('    ✅ Student 1 created:', student1.name);

    student2 = await studentService.createStudent(parentUser._id, studentData2);
    console.log('    ✅ Student 2 created:', student2.name);
    console.log('');

    // Test 2.2: Get all students for parent
    console.log('  Test 2.2: Getting parent students...');
    const students = await studentService.getParentStudents(parentUser._id, { page: 1, limit: 10 });
    console.log(`    ✅ Retrieved ${students.students.length} students`);
    console.log('');

    // Test 2.3: Get student by ID
    console.log('  Test 2.3: Getting student by ID...');
    const retrievedStudent = await studentService.getStudentById(student1._id, parentUser._id);
    console.log('    ✅ Student retrieved:', retrievedStudent.name);
    console.log('');

    // Test 2.4: Update student
    console.log('  Test 2.4: Updating student...');
    const updateData = {
      grade: '6th',
      interests: ['Math', 'Science', 'Chess']
    };
    const updatedStudent = await studentService.updateStudent(student1._id, parentUser._id, updateData);
    console.log('    ✅ Student updated - Grade:', updatedStudent.grade);
    console.log('');

    // Test 2.5: Get parent stats
    console.log('  Test 2.5: Getting parent stats...');
    const stats = await studentService.getParentStats(parentUser._id);
    console.log('    ✅ Stats:', stats);
    console.log('');

    // Test 2.6: Ownership verification
    console.log('  Test 2.6: Testing ownership verification...');
    const ownsStudent = await studentService.verifyOwnership(student1._id, parentUser._id);
    console.log('    ✅ Owns student:', ownsStudent);
    console.log('');

    // ===========================================
    // PART 3: Lesson Management Tests
    // ===========================================
    console.log('📝 PART 3: Testing Lesson Management');

    // Test 3.1: Create lessons
    console.log('  Test 3.1: Creating lessons...');

    const lessonData1 = {
      title: 'Introduction to Algebra',
      description: 'Learn the basics of algebra including variables, equations, and expressions.',
      category: 'Math',
      level: 'Beginner',
      duration: 60,
      price: 25,
      maxStudents: 10,
      learningObjectives: [
        'Understand variables and constants',
        'Solve simple equations',
        'Apply algebra to real-world problems'
      ],
      prerequisites: ['Basic arithmetic'],
      tags: ['algebra', 'math', 'equations']
    };

    const lessonData2 = {
      title: 'Advanced Calculus',
      description: 'Master derivatives, integrals, and their applications.',
      category: 'Math',
      level: 'Advanced',
      duration: 90,
      price: 45,
      maxStudents: 8,
      learningObjectives: [
        'Understand limits and continuity',
        'Master differentiation techniques',
        'Apply integration in problem solving'
      ],
      prerequisites: ['Algebra', 'Trigonometry'],
      tags: ['calculus', 'math', 'advanced']
    };

    lesson1 = await lessonService.createLesson(mentorUser._id, lessonData1);
    console.log('    ✅ Lesson 1 created:', lesson1.title);

    lesson2 = await lessonService.createLesson(mentorUser._id, lessonData2);
    console.log('    ✅ Lesson 2 created:', lesson2.title);
    console.log('');

    // Test 3.2: Get mentor lessons
    console.log('  Test 3.2: Getting mentor lessons...');
    const mentorLessons = await lessonService.getMentorLessons(mentorUser._id, { page: 1, limit: 10 });
    console.log(`    ✅ Retrieved ${mentorLessons.lessons.length} lessons`);
    console.log('');

    // Test 3.3: Publish a lesson
    console.log('  Test 3.3: Publishing lesson...');
    const publishedLesson = await lessonService.publishLesson(lesson1._id, mentorUser._id);
    console.log('    ✅ Lesson published - Status:', publishedLesson.status);
    console.log('');

    // Test 3.4: Get published lessons (public)
    console.log('  Test 3.4: Getting published lessons...');
    const publishedLessons = await lessonService.getPublishedLessons({ 
      page: 1, 
      limit: 10,
      category: 'Math'
    });
    console.log(`    ✅ Retrieved ${publishedLessons.lessons.length} published lessons`);
    console.log('');

    // Test 3.5: Get lesson by ID (as mentor)
    console.log('  Test 3.5: Getting lesson by ID (as mentor)...');
    const mentorViewLesson = await lessonService.getLessonById(lesson1._id, mentorUser._id, 'mentor');
    console.log('    ✅ Lesson retrieved:', mentorViewLesson.title);
    console.log('');

    // Test 3.6: Get public lesson (no auth)
    console.log('  Test 3.6: Getting public lesson...');
    const publicLesson = await lessonService.getPublicLesson(lesson1._id);
    console.log('    ✅ Public lesson retrieved:', publicLesson.title);
    console.log('');

    // Test 3.7: Update lesson
    console.log('  Test 3.7: Updating lesson...');
    const lessonUpdateData = {
      price: 30,
      description: 'Updated description with more comprehensive content.'
    };
    const updatedLesson = await lessonService.updateLesson(lesson1._id, mentorUser._id, lessonUpdateData);
    console.log('    ✅ Lesson updated - Price:', updatedLesson.price);
    console.log('');

    // Test 3.8: Get categories
    console.log('  Test 3.8: Getting lesson categories...');
    const categories = await lessonService.getCategories();
    console.log('    ✅ Categories:', categories);
    console.log('');

    // Test 3.9: Archive lesson
    console.log('  Test 3.9: Archiving lesson...');
    const archivedLesson = await lessonService.archiveLesson(lesson2._id, mentorUser._id);
    console.log('    ✅ Lesson archived - Status:', archivedLesson.status);
    console.log('');

    // Test 3.10: Search published lessons
    console.log('  Test 3.10: Searching published lessons...');
    const searchResults = await lessonService.getPublishedLessons({ 
      search: 'algebra',
      sortBy: 'rating'
    });
    console.log(`    ✅ Found ${searchResults.lessons.length} lessons matching search`);
    console.log('');

    // ===========================================
    // PART 4: Permission Tests
    // ===========================================
    console.log('📝 PART 4: Testing Permissions');

    // Test 4.1: Parent trying to access mentor's lesson (should fail)
    console.log('  Test 4.1: Parent accessing mentor lesson...');
    try {
      await lessonService.getLessonById(lesson1._id, parentUser._id, 'parent');
      console.log('    ❌ Should have failed!');
    } catch (error) {
      console.log('    ✅ Correctly denied access:', error.message);
    }

    // Test 4.2: Parent trying to update lesson (should fail)
    console.log('  Test 4.2: Parent updating lesson...');
    try {
      await lessonService.updateLesson(lesson1._id, parentUser._id, { price: 10 });
      console.log('    ❌ Should have failed!');
    } catch (error) {
      console.log('    ✅ Correctly denied access:', error.message);
    }

    // Test 4.3: Mentor trying to access another mentor's lesson (should fail)
    console.log('  Test 4.3: Mentor accessing another mentor\'s lesson...');
    
    // Create another mentor
    const mentorData2 = {
      email: 'test.mentor2@example.com',
      password: 'password123',
      role: 'mentor',
      profile: {
        name: 'Test Mentor 2'
      }
    };
    const mentor2 = await authService.signup(mentorData2);
    
    try {
      await lessonService.getLessonById(lesson1._id, mentor2.user._id, 'mentor');
      console.log('    ❌ Should have failed!');
    } catch (error) {
      console.log('    ✅ Correctly denied access:', error.message);
    }
    console.log('');

    // ===========================================
    // PART 5: Cleanup
    // ===========================================
    console.log('📝 PART 5: Cleanup');

    // Soft delete student
    await studentService.deleteStudent(student1._id, parentUser._id);
    console.log('✅ Student soft deleted');

    // Soft delete lesson
    await lessonService.deleteLesson(lesson1._id, mentorUser._id);
    console.log('✅ Lesson soft deleted');

    // Permanent cleanup
    await User.deleteMany({ email: /test.*@example.com/ });
    await Student.deleteMany({});
    await Lesson.deleteMany({});
    console.log('✅ All test data cleaned up');

    console.log('\n🎉 Phase 3 tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
  }
};

// Run tests
testPhase3();