# Mentorship Platform Backend

A complete Node.js backend for a mentorship platform with JWT authentication, role-based access, booking system, and LLM integration.

## 🚀 Quick Start

1. Clone repository
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and add your values
4. Start MongoDB
5. Run `npm run dev`

## 📋 API Documentation

[Include the API table from above]

## 🔑 Environment Variables
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mentorship
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
GEMINI_API_KEY=your-gemini-api-key


## 🏗️ Architecture

- **Modular Design**: Feature-based modules
- **MVC Pattern**: Routes → Controllers → Services → Repositories
- **Middleware Pipeline**: Auth, validation, rate limiting
- **Error Handling**: Centralized error handler

## 🧪 Testing

Run the complete test suite:
```bash
node scripts/test-complete.js

📊 Features
✅ JWT Authentication (Parent/Mentor signup)

✅ Student Management (Parent only)

✅ Lesson Management (Mentor only)

✅ Session Management

✅ Booking System

✅ LLM Text Summarization (Google Gemini)

✅ Rate Limiting

✅ Input Validation

✅ Role-based Access Control