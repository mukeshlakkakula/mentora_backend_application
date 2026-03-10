// scripts/test-phase4.js
import mongoose from 'mongoose';
import connectDB from '../src/config/database.js';
import User from '../src/modules/users/user.model.js';
import Student from '../src/modules/students/student.model.js';
import Lesson from '../src/modules/lessons/lesson.model.js';
import Session from '../src/modules/sessions/session.model.js';
import Booking from '../src/modules/bookings/booking.model.js';
import authService from '../src/modules/auth/auth.service.js';
import studentService from '../src/modules/students/student.service.js';
import lessonService from '../src/modules/lessons/lesson.service.js';
import sessionService from '../src/modules/sessions/session.service.js';
import bookingService from '../src/modules/bookings/booking.service.js';

const testPhase4 = async () => {
  console.log('🧪 Testing Phase 4: Booking & Session System...\n');

  try {
    // Connect to database
    await connectDB();
    
    // Clean up test data
    await User.deleteMany({ email: /test.*@example.com/ });
    await Student.deleteMany({});
    await Lesson.deleteMany({});
    await Session.deleteMany({});
    await Booking.deleteMany({});
    console.log('✅ Cleaned up existing test data\n');

    // Test Data
    let parentUser, mentorUser, student, lesson, session, booking;

    // ===========================================
    // PART 1: Create Test Users and Data
    // ===========================================
    console.log('📝 PART 1: Creating Test Data');

    // Create parent
    const parentData = {
      email: 'test.parent@example.com',
      password: 'password123',
      role: 'parent',
      profile: { name: 'Test Parent' }
    };
    const parent = await authService.signup(parentData);
    parentUser = parent.user;
    console.log('✅ Parent created');

    // Create mentor
    const mentorData = {
      email: 'test.mentor@example.com',
      password: 'password123',
      role: 'mentor',
      profile: { name: 'Test Mentor' }
    };
    const mentor = await authService.signup(mentorData);
    mentorUser = mentor.user;
    console.log('✅ Mentor created');

    // Create student
    const studentData = {
      name: 'Test Student',
      grade: '5th',
      age: 10
    };
    student = await studentService.createStudent(parentUser._id, studentData);
    console.log('✅ Student created');

    // Create lesson
    const lessonData = {
      title: 'Test Lesson',
      description: 'This is a test lesson for booking system',
      category: 'Math',
      duration: 60,
      price: 25,
      maxStudents: 10,
      learningObjectives: ['Test objective 1', 'Test objective 2']
    };
    lesson = await lessonService.createLesson(mentorUser._id, lessonData);
    await lessonService.publishLesson(lesson._id, mentorUser._id);
    console.log('✅ Lesson created and published');
    console.log('');

    // ===========================================
    // PART 2: Session Management Tests
    // ===========================================
    console.log('📝 PART 2: Testing Session Management');

    // Test 2.1: Create session
    console.log('  Test 2.1: Creating session...');
    const sessionData = {
      lessonId: lesson._id,
      title: 'Algebra Basics - Session 1',
      description: 'Introduction to variables and equations',
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      startTime: '10:00',
      endTime: '11:30',
      topic: 'Introduction to Algebra',
      capacity: 5,
      meetingDetails: {
        platform: 'Zoom',
        meetingId: '123-456-789',
        password: 'abc123'
      }
    };

    session = await sessionService.createSession(mentorUser._id, sessionData);
    console.log('    ✅ Session created:', session.title);
    console.log('    - Date:', session.date);
    console.log('    - Capacity:', session.capacity);
    console.log('');

    // Test 2.2: Get upcoming sessions
    console.log('  Test 2.2: Getting upcoming sessions...');
    const upcomingSessions = await sessionService.getUpcomingSessions();
    console.log(`    ✅ Found ${upcomingSessions.length} upcoming sessions`);
    console.log('');

    // Test 2.3: Get mentor sessions
    console.log('  Test 2.3: Getting mentor sessions...');
    const mentorSessions = await sessionService.getMentorSessions(mentorUser._id, {});
    console.log(`    ✅ Found ${mentorSessions.sessions.length} sessions for mentor`);
    console.log('');

    // Test 2.4: Get lesson sessions
    console.log('  Test 2.4: Getting lesson sessions...');
    const lessonSessions = await sessionService.getLessonSessions(lesson._id, {});
    console.log(`    ✅ Found ${lessonSessions.sessions.length} sessions for lesson`);
    console.log('');

    // ===========================================
    // PART 3: Booking Management Tests
    // ===========================================
    console.log('📝 PART 3: Testing Booking Management');

    // Test 3.1: Check availability
    console.log('  Test 3.1: Checking availability...');
    const availability = await bookingService.checkAvailability(session._id);
    console.log('    ✅ Availability:', availability);
    console.log('');

    // Test 3.2: Create booking
    console.log('  Test 3.2: Creating booking...');
    const bookingData = {
      studentId: student._id,
      lessonId: lesson._id,
      sessionId: session._id,
      payment: {
        amount: lesson.price,
        method: 'wallet'
      }
    };

    booking = await bookingService.createBooking(parentUser._id, bookingData);
    console.log('    ✅ Booking created');
    console.log('    - Reference:', booking.bookingReference);
    console.log('    - Status:', booking.status);
    console.log('');

    // Test 3.3: Get parent bookings
    console.log('  Test 3.3: Getting parent bookings...');
    const parentBookings = await bookingService.getParentBookings(parentUser._id, {});
    console.log(`    ✅ Found ${parentBookings.bookings.length} bookings`);
    console.log('');

    // Test 3.4: Get student bookings
    console.log('  Test 3.4: Getting student bookings...');
    const studentBookings = await bookingService.getStudentBookings(student._id, parentUser._id, {});
    console.log(`    ✅ Found ${studentBookings.bookings.length} bookings for student`);
    console.log('');

    // Test 3.5: Get session bookings (mentor view)
    console.log('  Test 3.5: Getting session bookings (mentor)...');
    const sessionBookings = await bookingService.getSessionBookings(session._id, mentorUser._id);
    console.log(`    ✅ Found ${sessionBookings.length} bookings for session`);
    console.log('');

    // Test 3.6: Get booking by reference
    console.log('  Test 3.6: Getting booking by reference...');
    const bookingByRef = await bookingService.getBookingByReference(
      booking.bookingReference, 
      parentUser._id, 
      'parent'
    );
    console.log('    ✅ Retrieved booking by reference');
    console.log('');

    // Test 3.7: Get upcoming bookings
    console.log('  Test 3.7: Getting upcoming bookings...');
    const upcomingBookings = await bookingService.getUpcomingBookings(parentUser._id);
    console.log(`    ✅ Found ${upcomingBookings.length} upcoming bookings`);
    console.log('');

    // Test 3.8: Process payment
    console.log('  Test 3.8: Processing payment...');
    const paidBooking = await bookingService.processPayment(booking._id);
    console.log('    ✅ Payment processed - Status:', paidBooking.payment.status);
    console.log('');

    // ===========================================
    // PART 4: Attendance and Feedback Tests
    // ===========================================
    console.log('📝 PART 4: Testing Attendance and Feedback');

    // Test 4.1: Mark attendance (mentor)
    console.log('  Test 4.1: Marking attendance...');
    const attendedBooking = await bookingService.markAttendance(booking._id, mentorUser._id, true);
    console.log('    ✅ Attendance marked - Attended:', attendedBooking.attended);
    console.log('');

    // Test 4.2: Mark session attendance
    console.log('  Test 4.2: Marking session attendance...');
    const updatedSession = await sessionService.markAttendance(
      session._id, 
      mentorUser._id, 
      student._id, 
      true
    );
    console.log('    ✅ Session attendance marked');
    console.log('');

    // Test 4.3: Add feedback
    console.log('  Test 4.3: Adding feedback...');
    const feedbackBooking = await bookingService.addFeedback(
      booking._id, 
      parentUser._id, 
      5, 
      'Great session! Very helpful.'
    );
    console.log('    ✅ Feedback added - Rating:', feedbackBooking.feedback.rating);
    console.log('');

    // ===========================================
    // PART 5: Cancellation Tests
    // ===========================================
    console.log('📝 PART 5: Testing Cancellations');

    // Create another student and booking for cancellation test
    const cancelTestStudent = await studentService.createStudent(parentUser._id, {
      name: 'Cancel Test Student',
      grade: '5th',
      age: 10
    });

    const bookingData2 = {
      studentId: cancelTestStudent._id,
      lessonId: lesson._id,
      sessionId: session._id,
      payment: { amount: lesson.price, method: 'wallet' }
    };
    
    const booking2 = await bookingService.createBooking(parentUser._id, bookingData2);
    console.log('  Test 5.1: Created second booking for cancellation test (different student)');

    // Test 5.2: Cancel booking
    console.log('  Test 5.2: Cancelling booking...');
    const cancelledBooking = await bookingService.cancelBooking(
      booking2._id, 
      parentUser._id, 
      'parent',
      'Schedule conflict'
    );
    console.log('    ✅ Booking cancelled - Status:', cancelledBooking.status);
    console.log('    - Reason:', cancelledBooking.cancellationReason);
    console.log('');

    // Test 5.3: Check availability after cancellation
    console.log('  Test 5.3: Checking availability after cancellation...');
    const updatedAvailability = await bookingService.checkAvailability(session._id);
    console.log('    ✅ Updated availability:', updatedAvailability);
    console.log('');

    // ===========================================
    // PART 6: Statistics Tests
    // ===========================================
    console.log('📝 PART 6: Testing Statistics');

    // Test 6.1: Get booking statistics
    console.log('  Test 6.1: Getting booking statistics...');
    const bookingStats = await bookingService.getBookingStats(parentUser._id);
    console.log('    ✅ Booking stats:', JSON.stringify(bookingStats, null, 2));
    console.log('');

    // Test 6.2: Get session statistics
    console.log('  Test 6.2: Getting session statistics...');
    const sessionStats = await sessionService.getSessionStats(mentorUser._id);
    console.log('    ✅ Session stats:', JSON.stringify(sessionStats, null, 2));
    console.log('');

    // ===========================================
    // PART 7: Error Handling Tests
    // ===========================================
    console.log('📝 PART 7: Testing Error Handling');

    // Test 7.1: Double booking prevention
    console.log('  Test 7.1: Testing double booking prevention...');
    try {
      await bookingService.createBooking(parentUser._id, bookingData);
      console.log('    ❌ Should have failed!');
    } catch (error) {
      console.log('    ✅ Correctly prevented double booking:', error.message);
    }

    // Test 7.2: Booking full session
    console.log('  Test 7.2: Testing full session booking...');
    
    // Fill the session to capacity
    for (let i = 0; i < session.capacity - 1; i++) {
      const newStudent = await studentService.createStudent(parentUser._id, {
        name: `Test Student ${i + 2}`,
        grade: '5th',
        age: 10
      });
      
      await bookingService.createBooking(parentUser._id, {
        studentId: newStudent._id,
        lessonId: lesson._id,
        sessionId: session._id,
        payment: { amount: lesson.price, method: 'wallet' }
      });
    }
    
    // Try to book one more
    try {
      const extraStudent = await studentService.createStudent(parentUser._id, {
        name: 'Extra Student',
        grade: '5th',
        age: 10
      });
      
      await bookingService.createBooking(parentUser._id, {
        studentId: extraStudent._id,
        lessonId: lesson._id,
        sessionId: session._id,
        payment: { amount: lesson.price, method: 'wallet' }
      });
      console.log('    ❌ Should have failed!');
    } catch (error) {
      console.log('    ✅ Correctly prevented overbooking:', error.message);
    }
    console.log('');

    // ===========================================
    // PART 8: Cleanup
    // ===========================================
    console.log('📝 PART 8: Cleanup');
    await User.deleteMany({ email: /test.*@example.com/ });
    await Student.deleteMany({});
    await Lesson.deleteMany({});
    await Session.deleteMany({});
    await Booking.deleteMany({});
    console.log('✅ All test data cleaned up');

    console.log('\n🎉 Phase 4 tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
  }
};

// Run tests
testPhase4();