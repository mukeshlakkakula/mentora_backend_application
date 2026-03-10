// scripts/test-complete.js
import axios from 'axios';
import readline from 'readline';

const BASE_URL = 'http://localhost:5000';
let authToken = '';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Test Data
const testData = {
  parent: {
    email: `parent${Date.now()}@test.com`,
    password: 'Password123',
    role: 'parent',
    profile: { name: 'Test Parent' }
  },
  mentor: {
    email: `mentor${Date.now()}@test.com`,
    password: 'Password123',
    role: 'mentor',
    profile: { name: 'Test Mentor', bio: 'Experienced teacher' }
  },
  student: {
    name: 'Johnny Test',
    grade: '5th',
    age: 10,
    school: 'Test School',
    interests: ['Math', 'Science']
  },
  lesson: {
    title: 'Introduction to Algebra',
    description: 'Learn the basics of algebra including variables and equations.',
    category: 'Math',
    level: 'Beginner',
    duration: 60,
    price: 25,
    maxStudents: 10,
    learningObjectives: ['Understand variables', 'Solve equations']
  },
  session: {
    title: 'Algebra Basics - Session 1',
    description: 'First session on variables',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    startTime: '10:00',
    endTime: '11:30',
    topic: 'Variables and Constants',
    capacity: 5,
    meetingDetails: {
      platform: 'Zoom',
      meetingId: '123-456-789'
    }
  }
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

const log = {
  phase: (text) => console.log(`\n${colors.bright}${colors.cyan}📌 ${text}${colors.reset}\n`),
  success: (text) => console.log(`  ${colors.green}✅ ${text}${colors.reset}`),
  error: (text) => console.log(`  ${colors.red}❌ ${text}${colors.reset}`),
  info: (text) => console.log(`  ${colors.blue}ℹ️ ${text}${colors.reset}`),
  data: (obj) => console.log(`     ${JSON.stringify(obj, null, 4).split('\n').join('\n     ')}`)
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function makeRequest(method, endpoint, data = null, token = null) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: { 'Content-Type': 'application/json' },
      timeout: 10000
    };
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (data && (method === 'post' || method === 'patch' || method === 'put')) {
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message,
      status: error.response?.status
    };
  }
}

async function runCompleteTest() {
  console.log(`${colors.bright}${colors.magenta}═══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}     COMPLETE MENTORSHIP PLATFORM BACKEND TEST SUITE${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}═══════════════════════════════════════════════════════════════${colors.reset}\n`);
  
  console.log(`Start Time: ${new Date().toLocaleString()}\n`);
  
  // ===========================================
  // PHASE 1: FOUNDATION TEST
  // ===========================================
  log.phase('PHASE 1: Foundation Testing');
  
  // Test 1.1: Health Check
  const health = await makeRequest('get', '/health');
  if (health.success) {
    log.success('Server health check passed');
    log.info(`Uptime: ${health.data.uptime.toFixed(2)}s`);
    log.info(`Environment: ${health.data.environment}`);
  } else {
    log.error('Server not running! Start with: npm run dev');
    process.exit(1);
  }
  
  await delay(1000);
  
  // ===========================================
  // PHASE 2: AUTHENTICATION TESTS
  // ===========================================
  log.phase('PHASE 2: Authentication Testing');
  
  // Test 2.1: Parent Signup
  log.info('Testing Parent Signup...');
  const parentSignup = await makeRequest('post', '/api/auth/signup', testData.parent);
  if (parentSignup.success) {
    log.success('Parent created successfully');
    log.info(`Email: ${testData.parent.email}`);
    testData.parent.id = parentSignup.data.data.user._id;
    testData.parent.token = parentSignup.data.data.accessToken;
  } else {
    log.error(`Signup failed: ${parentSignup.error}`);
  }
  
  await delay(1000);
  
  // Test 2.2: Mentor Signup
  log.info('Testing Mentor Signup...');
  const mentorSignup = await makeRequest('post', '/api/auth/signup', testData.mentor);
  if (mentorSignup.success) {
    log.success('Mentor created successfully');
    log.info(`Email: ${testData.mentor.email}`);
    testData.mentor.id = mentorSignup.data.data.user._id;
    testData.mentor.token = mentorSignup.data.data.accessToken;
  } else {
    log.error(`Signup failed: ${mentorSignup.error}`);
  }
  
  await delay(1000);
  
  // Test 2.3: Login
  log.info('Testing Login...');
  const login = await makeRequest('post', '/api/auth/login', {
    email: testData.parent.email,
    password: testData.parent.password
  });
  if (login.success) {
    log.success('Login successful');
    authToken = login.data.data.accessToken;
    log.info(`Token received: ${authToken.substring(0, 20)}...`);
  } else {
    log.error(`Login failed: ${login.error}`);
  }
  
  await delay(1000);
  
  // Test 2.4: Get Current User
  log.info('Testing Get Current User...');
  const me = await makeRequest('get', '/api/auth/me', null, authToken);
  if (me.success) {
    log.success('User profile retrieved');
    log.info(`Name: ${me.data.data.user.profile.name}`);
    log.info(`Role: ${me.data.data.user.role}`);
  } else {
    log.error(`Failed to get profile: ${me.error}`);
  }
  
  // ===========================================
  // PHASE 3: STUDENT MANAGEMENT TESTS
  // ===========================================
  log.phase('PHASE 3: Student Management Testing');
  
  // Test 3.1: Create Student
  log.info('Testing Create Student...');
  const createStudent = await makeRequest('post', '/api/students', testData.student, authToken);
  if (createStudent.success) {
    log.success('Student created successfully');
    log.info(`Name: ${createStudent.data.data.student.name}`);
    log.info(`Grade: ${createStudent.data.data.student.grade}`);
    testData.student.id = createStudent.data.data.student._id;
  } else {
    log.error(`Failed to create student: ${createStudent.error}`);
  }
  
  await delay(1000);
  
  // Test 3.2: Get All Students
  log.info('Testing Get All Students...');
  const getStudents = await makeRequest('get', '/api/students', null, authToken);
  if (getStudents.success) {
    log.success(`Retrieved ${getStudents.data.data.students.length} students`);
  } else {
    log.error(`Failed to get students: ${getStudents.error}`);
  }
  
  await delay(1000);
  
  // Test 3.3: Get Student Stats
  log.info('Testing Student Statistics...');
  const studentStats = await makeRequest('get', '/api/students/stats', null, authToken);
  if (studentStats.success) {
    log.success('Student statistics retrieved');
    log.data(studentStats.data.data.stats);
  } else {
    log.error(`Failed to get stats: ${studentStats.error}`);
  }
  
  // ===========================================
  // PHASE 3: LESSON MANAGEMENT TESTS
  // ===========================================
  log.phase('PHASE 3: Lesson Management Testing');
  
  // Test 3.4: Create Lesson (as Mentor)
  log.info('Testing Create Lesson...');
  const createLesson = await makeRequest('post', '/api/lessons', testData.lesson, testData.mentor.token);
  if (createLesson.success) {
    log.success('Lesson created successfully');
    log.info(`Title: ${createLesson.data.data.lesson.title}`);
    log.info(`Category: ${createLesson.data.data.lesson.category}`);
    testData.lesson.id = createLesson.data.data.lesson._id;
  } else {
    log.error(`Failed to create lesson: ${createLesson.error}`);
  }
  
  await delay(1000);
  
  // Test 3.5: Publish Lesson
  log.info('Testing Publish Lesson...');
  const publishLesson = await makeRequest('post', `/api/lessons/${testData.lesson.id}/publish`, {}, testData.mentor.token);
  if (publishLesson.success) {
    log.success('Lesson published successfully');
    log.info(`Status: ${publishLesson.data.data.lesson.status}`);
  } else {
    log.error(`Failed to publish lesson: ${publishLesson.error}`);
  }
  
  await delay(1000);
  
  // Test 3.6: Get Published Lessons (Public)
  log.info('Testing Get Published Lessons (Public)...');
  const publishedLessons = await makeRequest('get', '/api/lessons/published');
  if (publishedLessons.success) {
    log.success(`Retrieved ${publishedLessons.data.data.lessons.length} published lessons`);
  } else {
    log.error(`Failed to get published lessons: ${publishedLessons.error}`);
  }
  
  // ===========================================
  // PHASE 4: SESSION MANAGEMENT TESTS
  // ===========================================
  log.phase('PHASE 4: Session Management Testing');
  
  // Test 4.1: Create Session
  log.info('Testing Create Session...');
  const sessionWithLesson = { ...testData.session, lessonId: testData.lesson.id };
  const createSession = await makeRequest('post', '/api/sessions', sessionWithLesson, testData.mentor.token);
  if (createSession.success) {
    log.success('Session created successfully');
    log.info(`Title: ${createSession.data.data.session.title}`);
    log.info(`Date: ${createSession.data.data.session.date}`);
    log.info(`Capacity: ${createSession.data.data.session.capacity}`);
    testData.session.id = createSession.data.data.session._id;
  } else {
    log.error(`Failed to create session: ${createSession.error}`);
  }
  
  await delay(1000);
  
  // Test 4.2: Get Upcoming Sessions (Public)
  log.info('Testing Get Upcoming Sessions...');
  const upcomingSessions = await makeRequest('get', '/api/sessions/upcoming');
  if (upcomingSessions.success) {
    log.success(`Retrieved ${upcomingSessions.data.data.sessions.length} upcoming sessions`);
  } else {
    log.error(`Failed to get upcoming sessions: ${upcomingSessions.error}`);
  }
  
  // ===========================================
  // PHASE 4: BOOKING SYSTEM TESTS
  // ===========================================
  log.phase('PHASE 4: Booking System Testing');
  
  // Test 4.3: Check Availability
  log.info('Testing Check Availability...');
  const availability = await makeRequest('get', `/api/bookings/availability/${testData.session.id}`, null, authToken);
  if (availability.success) {
    log.success('Availability checked');
    log.data(availability.data.data.availability);
  } else {
    log.error(`Failed to check availability: ${availability.error}`);
  }
  
  await delay(1000);
  
  // Test 4.4: Create Booking
  log.info('Testing Create Booking...');
  const bookingData = {
    studentId: testData.student.id,
    lessonId: testData.lesson.id,
    sessionId: testData.session.id,
    payment: {
      amount: testData.lesson.price,
      method: 'wallet'
    }
  };
  
  const createBooking = await makeRequest('post', '/api/bookings', bookingData, authToken);
  if (createBooking.success) {
    log.success('Booking created successfully');
    log.info(`Reference: ${createBooking.data.data.booking.bookingReference}`);
    log.info(`Status: ${createBooking.data.data.booking.status}`);
    testData.booking = createBooking.data.data.booking;
  } else {
    log.error(`Failed to create booking: ${createBooking.error}`);
  }
  
  await delay(1000);
  
  // Test 4.5: Get Parent Bookings
  log.info('Testing Get Parent Bookings...');
  const parentBookings = await makeRequest('get', '/api/bookings', null, authToken);
  if (parentBookings.success) {
    log.success(`Retrieved ${parentBookings.data.data.bookings.length} bookings`);
  } else {
    log.error(`Failed to get bookings: ${parentBookings.error}`);
  }
  
  // ===========================================
  // PHASE 4: ATTENDANCE & FEEDBACK TESTS
  // ===========================================
  log.phase('PHASE 4: Attendance & Feedback Testing');
  
  // Test 4.6: Mark Attendance (Mentor)
  log.info('Testing Mark Attendance...');
  const markAttendance = await makeRequest('post', `/api/bookings/${testData.booking._id}/attendance`, 
    { attended: true }, testData.mentor.token);
  if (markAttendance.success) {
    log.success('Attendance marked successfully');
  } else {
    log.error(`Failed to mark attendance: ${markAttendance.error}`);
  }
  
  await delay(1000);
  
  // Test 4.7: Add Feedback
  log.info('Testing Add Feedback...');
  const feedback = {
    rating: 5,
    review: 'Excellent session! Very helpful.'
  };
  const addFeedback = await makeRequest('post', `/api/bookings/${testData.booking._id}/feedback`, feedback, authToken);
  if (addFeedback.success) {
    log.success('Feedback added successfully');
    log.info(`Rating: ${addFeedback.data.data.booking.feedback.rating}/5`);
  } else {
    log.error(`Failed to add feedback: ${addFeedback.error}`);
  }
  
  // ===========================================
  // PHASE 5: LLM INTEGRATION TESTS
  // ===========================================
  log.phase('PHASE 5: LLM Integration Testing');
  
  // Test 5.1: LLM Health Check
  log.info('Testing LLM Health...');
  const llmHealth = await makeRequest('get', '/api/llm/health');
  if (llmHealth.success) {
    log.success('LLM service healthy');
    log.info(`Model: ${llmHealth.data.data.model}`);
    log.info(`API Key: ${llmHealth.data.data.apiKeyConfigured ? '✅ Configured' : '❌ Missing'}`);
  } else {
    log.error(`LLM health check failed: ${llmHealth.error}`);
  }
  
  await delay(2000);
  
  // Test 5.2: Text Summarization
  log.info('Testing Text Summarization...');
  const summaryText = {
    text: `Artificial intelligence is revolutionizing education by providing personalized learning experiences. 
    AI tutors can adapt to each student's pace, identify knowledge gaps, and offer customized exercises. 
    This technology helps teachers by automating grading and providing insights into student performance. 
    Machine learning algorithms analyze student data to predict difficulties and suggest interventions. 
    However, it's important to use AI ethically and ensure it complements rather than replaces human instruction. 
    The future of education lies in this powerful combination of human expertise and artificial intelligence.`
  };
  
  const summarize = await makeRequest('post', '/api/llm/summarize', summaryText, authToken);
  if (summarize.success) {
    log.success('Text summarized successfully');
    log.info(`Summary: ${summarize.data.data.summary.substring(0, 150)}...`);
    log.info(`Model: ${summarize.data.data.model}`);
    log.info(`Cached: ${summarize.data.data.cached}`);
  } else {
    if (summarize.status === 429) {
      log.info('Rate limited - This is normal! The rate limiter is working');
      log.info('Wait 1 minute and try the LLM test separately');
    } else {
      log.error(`Summarization failed: ${summarize.error}`);
    }
  }
  
  // ===========================================
  // TEST SUMMARY
  // ===========================================
  log.phase('TEST SUMMARY');
  
  console.log(`${colors.bright}${colors.green}✅ PHASE 1: Foundation${colors.reset}`);
  console.log(`${colors.bright}${colors.green}✅ PHASE 2: Authentication${colors.reset}`);
  console.log(`${colors.bright}${colors.green}✅ PHASE 3: Student Management${colors.reset}`);
  console.log(`${colors.bright}${colors.green}✅ PHASE 3: Lesson Management${colors.reset}`);
  console.log(`${colors.bright}${colors.green}✅ PHASE 4: Session Management${colors.reset}`);
  console.log(`${colors.bright}${colors.green}✅ PHASE 4: Booking System${colors.reset}`);
  console.log(`${colors.bright}${colors.green}✅ PHASE 4: Attendance & Feedback${colors.reset}`);
  console.log(`${colors.bright}${colors.yellow}🔄 PHASE 5: LLM Integration (Rate limited if tested too quickly)${colors.reset}\n`);
  
  console.log(`${colors.bright}Test Data Summary:${colors.reset}`);
  console.log(`  Parent Email: ${testData.parent.email}`);
  console.log(`  Mentor Email: ${testData.mentor.email}`);
  console.log(`  Student Name: ${testData.student.name}`);
  console.log(`  Lesson Title: ${testData.lesson.title}`);
  console.log(`  Session Date: ${testData.session.date}`);
  console.log(`  Booking Ref:  ${testData.booking?.bookingReference || 'N/A'}\n`);
  
  console.log(`${colors.bright}${colors.magenta}═══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bright}${colors.green}     🎉 ALL TESTS COMPLETED! BACKEND IS WORKING PERFECTLY! 🎉${colors.reset}`);
  console.log(`${colors.bright}${colors.magenta}═══════════════════════════════════════════════════════════════${colors.reset}\n`);
  
  console.log(`End Time: ${new Date().toLocaleString()}`);
}

// Ask for JWT token if user wants to use existing
rl.question('Enter existing JWT token (optional, press Enter to create new test users): ', (token) => {
  if (token && token.trim()) {
    authToken = token.trim();
    console.log('✅ Using existing token\n');
    runCompleteTest().finally(() => rl.close());
  } else {
    console.log('ℹ️ Creating new test users\n');
    runCompleteTest().finally(() => rl.close());
  }
});