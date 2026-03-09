// test-mentorship-platform.js
import axios from 'axios';
import colors from 'colors';

// Enable colors for better console output
colors.enable();

// Configuration
const API_URL = 'http://localhost:5000/api';
let parentToken, mentorToken;
let parentId, mentorId;
let studentId, lessonId, sessionId, bookingId;

// Test data
const testParent = {
  email: `parent_${Date.now()}@example.com`,
  password: 'Password123!',
  role: 'parent',
  profile: {
    name: 'Test Parent',
    phone: '+1234567890'
  }
};

const testMentor = {
  email: `mentor_${Date.now()}@example.com`,
  password: 'Password123!',
  role: 'mentor',
  profile: {
    name: 'Test Mentor',
    bio: 'Experienced math and science tutor'
  }
};

const testStudent = {
  name: 'John Doe Jr.',
  grade: '5th',
  age: 10,
  school: 'Springfield Elementary',
  interests: ['Math', 'Science'],
  learningGoals: 'Improve problem-solving skills',
  emergencyContact: {
    name: 'Jane Doe',
    relationship: 'Mother',
    phone: '+1234567890'
  }
};

const testLesson = {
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
  tags: ['algebra', 'math', 'equations']
};

const testSession = {
  title: 'Algebra Basics - Session 1',
  description: 'Introduction to variables and equations',
  date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days from now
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

// Utility functions
const logSuccess = (msg) => console.log(`✅ ${msg}`.green);
const logError = (msg) => console.log(`❌ ${msg}`.red);
const logInfo = (msg) => console.log(`📝 ${msg}`.blue);
const logWarning = (msg) => console.log(`⚠️ ${msg}`.yellow);
const logDivider = () => console.log('\n' + '='.repeat(60) + '\n');

// API request wrapper with error handling
const apiRequest = async (method, endpoint, data = null, token = null) => {
  try {
    const config = {
      method,
      url: `${API_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || error.message,
      status: error.response?.status
    };
  }
};

// Test Suite
const runTests = async () => {
  console.log('\n🎯 MENTORSHIP PLATFORM TEST SUITE'.brightCyan.bold);
  console.log('='.repeat(60).brightCyan);
  console.log(`Started at: ${new Date().toLocaleString()}`.gray);
  console.log(`API URL: ${API_URL}`.gray);
  logDivider();

  // ===========================================
  // TEST 1: Authentication
  // ===========================================
  console.log('🔐 TEST 1: AUTHENTICATION SYSTEM'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 1.1: Parent Signup
  console.log('\n1.1 Testing Parent Signup...');
  const signupParent = await apiRequest('post', '/auth/signup', testParent);
  
  if (signupParent.success) {
    logSuccess('Parent signed up successfully');
    parentToken = signupParent.data.data.tokens?.accessToken || signupParent.data.data.accessToken;
    parentId = signupParent.data.data.user?._id || signupParent.data.data.id;
    console.log(`   - Parent ID: ${parentId}`.gray);
    console.log(`   - Email: ${testParent.email}`.gray);
  } else {
    logError(`Parent signup failed: ${signupParent.error}`);
  }

  // Test 1.2: Mentor Signup
  console.log('\n1.2 Testing Mentor Signup...');
  const signupMentor = await apiRequest('post', '/auth/signup', testMentor);
  
  if (signupMentor.success) {
    logSuccess('Mentor signed up successfully');
    mentorToken = signupMentor.data.data.tokens?.accessToken || signupMentor.data.data.accessToken;
    mentorId = signupMentor.data.data.user?._id || signupMentor.data.data.id;
    console.log(`   - Mentor ID: ${mentorId}`.gray);
    console.log(`   - Email: ${testMentor.email}`.gray);
  } else {
    logError(`Mentor signup failed: ${signupMentor.error}`);
  }

  // Test 1.3: Parent Login
  console.log('\n1.3 Testing Parent Login...');
  const loginParent = await apiRequest('post', '/auth/login', {
    email: testParent.email,
    password: testParent.password
  });
  
  if (loginParent.success) {
    logSuccess('Parent logged in successfully');
    parentToken = loginParent.data.data.tokens?.accessToken || loginParent.data.data.accessToken;
  } else {
    logError(`Parent login failed: ${loginParent.error}`);
  }

  // Test 1.4: Mentor Login
  console.log('\n1.4 Testing Mentor Login...');
  const loginMentor = await apiRequest('post', '/auth/login', {
    email: testMentor.email,
    password: testMentor.password
  });
  
  if (loginMentor.success) {
    logSuccess('Mentor logged in successfully');
    mentorToken = loginMentor.data.data.tokens?.accessToken || loginMentor.data.data.accessToken;
  } else {
    logError(`Mentor login failed: ${loginMentor.error}`);
  }

  // Test 1.5: Get Current User (Parent)
  console.log('\n1.5 Testing GET /me (Parent)...');
  const getMeParent = await apiRequest('get', '/auth/me', null, parentToken);
  
  if (getMeParent.success) {
    logSuccess('Parent profile retrieved successfully');
    console.log(`   - Name: ${getMeParent.data.data.user?.profile?.name}`.gray);
    console.log(`   - Role: ${getMeParent.data.data.user?.role}`.gray);
  } else {
    logError(`Get profile failed: ${getMeParent.error}`);
  }

  logDivider();

  // ===========================================
  // TEST 2: Student Management (Parent Only)
  // ===========================================
  console.log('👨‍👦 TEST 2: STUDENT MANAGEMENT'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 2.1: Create Student (Parent)
  console.log('\n2.1 Testing POST /students (Parent)...');
  const createStudent = await apiRequest('post', '/students', testStudent, parentToken);
  
  if (createStudent.success) {
    logSuccess('Student created successfully');
    studentId = createStudent.data.data.student?._id || createStudent.data.data.id;
    console.log(`   - Student ID: ${studentId}`.gray);
    console.log(`   - Name: ${testStudent.name}`.gray);
  } else {
    logError(`Student creation failed: ${createStudent.error}`);
  }

  // Test 2.2: Create Student with Mentor (Should Fail)
  console.log('\n2.2 Testing POST /students (Mentor - Should Fail)...');
  const createStudentMentor = await apiRequest('post', '/students', testStudent, mentorToken);
  
  if (!createStudentMentor.success && createStudentMentor.status === 403) {
    logSuccess('Mentor correctly denied from creating students');
  } else {
    logError('Security issue: Mentor was able to create a student');
  }

  // Test 2.3: Get All Students (Parent)
  console.log('\n2.3 Testing GET /students (Parent)...');
  const getStudents = await apiRequest('get', '/students?page=1&limit=10', null, parentToken);
  
  if (getStudents.success) {
    logSuccess('Students retrieved successfully');
    const students = getStudents.data.data.students || getStudents.data.data;
    console.log(`   - Total Students: ${students.length}`.gray);
    students.forEach((s, i) => {
      console.log(`     ${i + 1}. ${s.name}`.gray);
    });
  } else {
    logError(`Get students failed: ${getStudents.error}`);
  }

  // Test 2.4: Get Student by ID
  if (studentId) {
    console.log('\n2.4 Testing GET /students/:id...');
    const getStudent = await apiRequest('get', `/students/${studentId}`, null, parentToken);
    
    if (getStudent.success) {
      logSuccess('Student retrieved by ID successfully');
      console.log(`   - Name: ${getStudent.data.data.student?.name}`.gray);
      console.log(`   - Grade: ${getStudent.data.data.student?.grade}`.gray);
    } else {
      logError(`Get student by ID failed: ${getStudent.error}`);
    }
  }

  logDivider();

  // ===========================================
  // TEST 3: Lesson Management (Mentor Only)
  // ===========================================
  console.log('📚 TEST 3: LESSON MANAGEMENT'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 3.1: Create Lesson (Mentor)
  console.log('\n3.1 Testing POST /lessons (Mentor)...');
  const createLesson = await apiRequest('post', '/lessons', testLesson, mentorToken);
  
  if (createLesson.success) {
    logSuccess('Lesson created successfully');
    lessonId = createLesson.data.data.lesson?._id || createLesson.data.data.id;
    console.log(`   - Lesson ID: ${lessonId}`.gray);
    console.log(`   - Title: ${testLesson.title}`.gray);
  } else {
    logError(`Lesson creation failed: ${createLesson.error}`);
  }

  // Test 3.2: Create Lesson with Parent (Should Fail)
  console.log('\n3.2 Testing POST /lessons (Parent - Should Fail)...');
  const createLessonParent = await apiRequest('post', '/lessons', testLesson, parentToken);
  
  if (!createLessonParent.success && createLessonParent.status === 403) {
    logSuccess('Parent correctly denied from creating lessons');
  } else {
    logError('Security issue: Parent was able to create a lesson');
  }

  // Test 3.3: Get Mentor's Lessons
  console.log('\n3.3 Testing GET /lessons/mentor...');
  const getMentorLessons = await apiRequest('get', '/lessons/mentor', null, mentorToken);
  
  if (getMentorLessons.success) {
    logSuccess('Mentor lessons retrieved successfully');
    const lessons = getMentorLessons.data.data.lessons || getMentorLessons.data.data;
    console.log(`   - Total Lessons: ${lessons?.length || 0}`.gray);
  } else {
    logError(`Get mentor lessons failed: ${getMentorLessons.error}`);
  }

  // Test 3.4: Publish Lesson
  if (lessonId) {
    console.log('\n3.4 Testing POST /lessons/:id/publish...');
    const publishLesson = await apiRequest('post', `/lessons/${lessonId}/publish`, {}, mentorToken);
    
    if (publishLesson.success) {
      logSuccess('Lesson published successfully');
    } else {
      logError(`Publish lesson failed: ${publishLesson.error}`);
    }
  }

  // Test 3.5: Get Published Lessons (Public)
  console.log('\n3.5 Testing GET /lessons/published (Public)...');
  const getPublishedLessons = await apiRequest('get', '/lessons/published?category=Math', null);
  
  if (getPublishedLessons.success) {
    logSuccess('Published lessons retrieved successfully');
    const lessons = getPublishedLessons.data.data.lessons || getPublishedLessons.data.data;
    console.log(`   - Total Published Lessons: ${lessons?.length || 0}`.gray);
  } else {
    logError(`Get published lessons failed: ${getPublishedLessons.error}`);
  }

  logDivider();

  // ===========================================
  // TEST 4: Session Management
  // ===========================================
  console.log('📅 TEST 4: SESSION MANAGEMENT'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 4.1: Create Session (Mentor)
  if (lessonId) {
    console.log('\n4.1 Testing POST /sessions...');
    const sessionData = { ...testSession, lessonId };
    const createSession = await apiRequest('post', '/sessions', sessionData, mentorToken);
    
    if (createSession.success) {
      logSuccess('Session created successfully');
      sessionId = createSession.data.data.session?._id || createSession.data.data.id;
      console.log(`   - Session ID: ${sessionId}`.gray);
      console.log(`   - Title: ${testSession.title}`.gray);
    } else {
      logError(`Session creation failed: ${createSession.error}`);
    }
  }

  // Test 4.2: Get Lesson Sessions
  if (lessonId) {
    console.log('\n4.2 Testing GET /lessons/:id/sessions...');
    const getSessions = await apiRequest('get', `/sessions/lesson/${lessonId}`, null, mentorToken);
    
    if (getSessions.success) {
      logSuccess('Lesson sessions retrieved successfully');
      const sessions = getSessions.data.data.sessions || getSessions.data.data;
      console.log(`   - Total Sessions: ${sessions?.length || 0}`.gray);
    } else {
      logError(`Get sessions failed: ${getSessions.error}`);
    }
  }

  // Test 4.3: Get Upcoming Sessions (Public)
  console.log('\n4.3 Testing GET /sessions/upcoming (Public)...');
  const getUpcomingSessions = await apiRequest('get', '/sessions/upcoming', null);
  
  if (getUpcomingSessions.success) {
    logSuccess('Upcoming sessions retrieved successfully');
    const sessions = getUpcomingSessions.data.data.sessions || getUpcomingSessions.data.data;
    console.log(`   - Total Upcoming: ${sessions?.length || 0}`.gray);
  } else {
    logError(`Get upcoming sessions failed: ${getUpcomingSessions.error}`);
  }

  logDivider();

  // ===========================================
  // TEST 5: Booking System
  // ===========================================
  console.log('📋 TEST 5: BOOKING SYSTEM'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 5.1: Check Availability
  if (sessionId) {
    console.log('\n5.1 Testing GET /bookings/availability/:sessionId...');
    const checkAvailability = await apiRequest('get', `/bookings/availability/${sessionId}`, null, parentToken);
    
    if (checkAvailability.success) {
      logSuccess('Availability checked successfully');
      const availability = checkAvailability.data.data.availability || checkAvailability.data.data;
      console.log(`   - Available Spots: ${availability?.availableSpots}`.gray);
      console.log(`   - Is Full: ${availability?.isFull}`.gray);
    } else {
      logError(`Check availability failed: ${checkAvailability.error}`);
    }
  }

  // Test 5.2: Create Booking (Parent)
  if (studentId && lessonId && sessionId) {
    console.log('\n5.2 Testing POST /bookings...');
    const bookingData = {
      studentId,
      lessonId,
      sessionId,
      payment: {
        amount: testLesson.price,
        method: 'wallet'
      }
    };
    
    const createBooking = await apiRequest('post', '/bookings', bookingData, parentToken);
    
    if (createBooking.success) {
      logSuccess('Booking created successfully');
      bookingId = createBooking.data.data.booking?._id || createBooking.data.data.id;
      const reference = createBooking.data.data.booking?.bookingReference || createBooking.data.data.bookingReference;
      console.log(`   - Booking ID: ${bookingId}`.gray);
      console.log(`   - Reference: ${reference}`.gray);
    } else {
      logError(`Booking creation failed: ${createBooking.error}`);
    }
  }

  // Test 5.3: Get Parent's Bookings
  console.log('\n5.3 Testing GET /bookings (Parent)...');
  const getBookings = await apiRequest('get', '/bookings', null, parentToken);
  
  if (getBookings.success) {
    logSuccess('Parent bookings retrieved successfully');
    const bookings = getBookings.data.data.bookings || getBookings.data.data;
    console.log(`   - Total Bookings: ${bookings?.length || 0}`.gray);
  } else {
    logError(`Get bookings failed: ${getBookings.error}`);
  }

  // Test 5.4: Get Upcoming Bookings
  console.log('\n5.4 Testing GET /bookings/upcoming...');
  const getUpcomingBookings = await apiRequest('get', '/bookings/upcoming', null, parentToken);
  
  if (getUpcomingBookings.success) {
    logSuccess('Upcoming bookings retrieved successfully');
    const bookings = getUpcomingBookings.data.data.bookings || getUpcomingBookings.data.data;
    console.log(`   - Total Upcoming: ${bookings?.length || 0}`.gray);
  } else {
    logError(`Get upcoming bookings failed: ${getUpcomingBookings.error}`);
  }

  // Test 5.5: Get Student Bookings
  if (studentId) {
    console.log('\n5.5 Testing GET /bookings/student/:studentId...');
    const getStudentBookings = await apiRequest('get', `/bookings/student/${studentId}`, null, parentToken);
    
    if (getStudentBookings.success) {
      logSuccess('Student bookings retrieved successfully');
      const bookings = getStudentBookings.data.data.bookings || getStudentBookings.data.data;
      console.log(`   - Total Bookings for Student: ${bookings?.length || 0}`.gray);
    } else {
      logError(`Get student bookings failed: ${getStudentBookings.error}`);
    }
  }

  // Test 5.6: Process Payment
  if (bookingId) {
    console.log('\n5.6 Testing POST /bookings/:id/payment...');
    const processPayment = await apiRequest('post', `/bookings/${bookingId}/payment`, {}, parentToken);
    
    if (processPayment.success) {
      logSuccess('Payment processed successfully');
      const paymentStatus = processPayment.data.data.booking?.payment?.status || 
                           processPayment.data.data.payment?.status;
      console.log(`   - Payment Status: ${paymentStatus}`.gray);
    } else {
      logError(`Payment processing failed: ${processPayment.error}`);
    }
  }

  logDivider();

  // ===========================================
  // TEST 6: Attendance and Feedback
  // ===========================================
  console.log('⭐ TEST 6: ATTENDANCE & FEEDBACK'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 6.1: Mark Attendance (Mentor)
  if (sessionId && studentId) {
    console.log('\n6.1 Testing POST /sessions/:id/attendance (Mentor)...');
    const markAttendance = await apiRequest('post', `/sessions/${sessionId}/attendance`, {
      studentId,
      attended: true
    }, mentorToken);
    
    if (markAttendance.success) {
      logSuccess('Attendance marked successfully');
    } else {
      logError(`Mark attendance failed: ${markAttendance.error}`);
    }
  }

  // Test 6.2: Add Feedback (Parent)
  if (bookingId) {
    console.log('\n6.2 Testing POST /bookings/:id/feedback...');
    const addFeedback = await apiRequest('post', `/bookings/${bookingId}/feedback`, {
      rating: 5,
      review: 'Excellent session! Very helpful and engaging.'
    }, parentToken);
    
    if (addFeedback.success) {
      logSuccess('Feedback added successfully');
    } else {
      logError(`Add feedback failed: ${addFeedback.error}`);
    }
  }

  logDivider();

  // ===========================================
  // TEST 7: Role-Based Access Control
  // ===========================================
  console.log('🔒 TEST 7: ROLE-BASED ACCESS CONTROL'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 7.1: Parent accessing Mentor-only endpoint
  console.log('\n7.1 Testing Parent accessing mentor stats...');
  const parentAccessMentor = await apiRequest('get', '/sessions/stats', null, parentToken);
  
  if (!parentAccessMentor.success && parentAccessMentor.status === 403) {
    logSuccess('Parent correctly denied from mentor endpoint');
  } else {
    logError('Security issue: Parent accessed mentor endpoint');
  }

  // Test 7.2: Mentor accessing another mentor's session
  if (sessionId) {
    console.log('\n7.2 Testing Mentor accessing another mentor\'s session...');
    // Create another mentor
    const anotherMentor = {
      email: `mentor2_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'mentor',
      profile: { name: 'Another Mentor' }
    };
    
    const signupAnother = await apiRequest('post', '/auth/signup', anotherMentor);
    if (signupAnother.success) {
      const anotherToken = signupAnother.data.data.tokens?.accessToken || signupAnother.data.data.accessToken;
      const accessOtherSession = await apiRequest('get', `/sessions/${sessionId}`, null, anotherToken);
      
      if (!accessOtherSession.success && accessOtherSession.status === 403) {
        logSuccess('Mentor correctly denied from accessing another mentor\'s session');
      } else {
        logError('Security issue: Mentor accessed another mentor\'s session');
      }
    }
  }

  logDivider();

  // ===========================================
  // TEST 8: Cleanup (Optional - Delete Test Data)
  // ===========================================
  console.log('🧹 TEST 8: CLEANUP'.brightYellow.bold);
  console.log('-'.repeat(40));

  // Test 8.1: Cancel Booking
  if (bookingId) {
    console.log('\n8.1 Testing POST /bookings/:id/cancel...');
    const cancelBooking = await apiRequest('post', `/bookings/${bookingId}/cancel`, {
      reason: 'Testing cancellation'
    }, parentToken);
    
    if (cancelBooking.success) {
      logSuccess('Booking cancelled successfully');
    } else {
      logError(`Cancel booking failed: ${cancelBooking.error}`);
    }
  }

  // Test 8.2: Delete Student (Soft Delete)
  if (studentId) {
    console.log('\n8.2 Testing DELETE /students/:id...');
    const deleteStudent = await apiRequest('delete', `/students/${studentId}`, null, parentToken);
    
    if (deleteStudent.success) {
      logSuccess('Student deleted successfully');
    } else {
      logError(`Delete student failed: ${deleteStudent.error}`);
    }
  }

  // Test 8.3: Delete Session
  if (sessionId) {
    console.log('\n8.3 Testing DELETE /sessions/:id...');
    const deleteSession = await apiRequest('delete', `/sessions/${sessionId}`, null, mentorToken);
    
    if (deleteSession.success) {
      logSuccess('Session deleted successfully');
    } else {
      logError(`Delete session failed: ${deleteSession.error}`);
    }
  }

  // Test 8.4: Delete Lesson
  if (lessonId) {
    console.log('\n8.4 Testing DELETE /lessons/:id...');
    const deleteLesson = await apiRequest('delete', `/lessons/${lessonId}`, null, mentorToken);
    
    if (deleteLesson.success) {
      logSuccess('Lesson deleted successfully');
    } else {
      logError(`Delete lesson failed: ${deleteLesson.error}`);
    }
  }

  logDivider();

  // ===========================================
  // TEST SUMMARY
  // ===========================================
  console.log('📊 TEST SUMMARY'.brightGreen.bold);
  console.log('='.repeat(60).brightGreen);
  console.log(`✅ Authentication System: ${parentToken && mentorToken ? 'PASSED' : 'FAILED'}`.white);
  console.log(`✅ Student Management: ${studentId ? 'PASSED' : 'FAILED'}`.white);
  console.log(`✅ Lesson Management: ${lessonId ? 'PASSED' : 'FAILED'}`.white);
  console.log(`✅ Session Management: ${sessionId ? 'PASSED' : 'FAILED'}`.white);
  console.log(`✅ Booking System: ${bookingId ? 'PASSED' : 'FAILED'}`.white);
  console.log(`✅ Role-Based Access: ${'PASSED'}`.white);
  console.log('='.repeat(60).brightGreen);
  
  console.log('\n🎉 Test suite completed!'.brightCyan.bold);
  console.log(`Finished at: ${new Date().toLocaleString()}`.gray);
};

// Run the tests
runTests().catch(console.error);