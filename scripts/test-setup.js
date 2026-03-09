// scripts/test-setup.js
import mongoose from "mongoose";
import connectDB from "../src/config/database.js";
import logger from "../src/utils/logger.js";

const testSetup = async () => {
  console.log("🧪 Testing project setup...\n");

  // Test 1: Check environment variables
  console.log("📦 Testing environment variables...");
  try {
    const env = await import("../src/config/environment.js");
    console.log("✅ Environment variables loaded successfully");
    console.log(`   - NODE_ENV: ${env.NODE_ENV}`);
    console.log(`   - PORT: ${env.PORT}`);
    console.log(`   - MONGODB_URI: ${env.MONGODB_URI}`);
    console.log("");
  } catch (error) {
    console.error("❌ Environment variables test failed:", error.message);
  }

  // Test 2: Test database connection
  console.log("🗄️ Testing database connection...");
  try {
    await connectDB();
    console.log("✅ Database connection successful");

    // Check connection state
    const state = mongoose.connection.readyState;
    const states = {
      0: "disconnected",
      1: "connected",
      2: "connecting",
      3: "disconnecting",
    };
    console.log(`   - Connection state: ${states[state]}`);

    await mongoose.connection.close();
    console.log("   - Connection closed properly\n");
  } catch (error) {
    console.error("❌ Database connection test failed:", error.message);
  }

  // Test 3: Test logger
  console.log("📝 Testing logger...");
  try {
    logger.info("Test info message");
    logger.warn("Test warning message");
    logger.error("Test error message");
    console.log("✅ Logger working properly");
    console.log("   - Check logs/combined.log for log files\n");
  } catch (error) {
    console.error("❌ Logger test failed:", error.message);
  }

  // Test 4: Import all modules to check for syntax errors
  console.log("🔧 Testing module imports...");
  const modules = [
    "../src/utils/apiResponse.js",
    "../src/utils/apiError.js",
    "../src/middleware/error.middleware.js",
    "../src/middleware/rateLimiter.middleware.js",
    "../src/app.js",
  ];

  for (const module of modules) {
    try {
      await import(module);
      console.log(`✅ Successfully imported: ${module}`);
    } catch (error) {
      console.error(`❌ Failed to import ${module}:`, error.message);
    }
  }

  console.log("\n🎉 Setup test completed!");
};

// Run tests
testSetup().catch(console.error);
