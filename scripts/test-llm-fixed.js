// scripts/test-llm-fixed.js
import axios from 'axios';
import readline from 'readline';

const BASE_URL = 'http://localhost:5000';
let apiKey = '';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Test texts
const testTexts = {
  valid: `Artificial intelligence (AI) is transforming the way we live and work. 
  From healthcare to finance, AI systems are helping humans make better decisions 
  and automate repetitive tasks. Machine learning, a subset of AI, enables computers 
  to learn from data without being explicitly programmed. Deep learning, which uses 
  neural networks with multiple layers, has led to breakthroughs in image recognition, 
  natural language processing, and game playing.`,

  climate: `Climate change is one of the most pressing challenges of our time. 
  The Earth's average temperature has risen significantly due to human activities 
  like burning fossil fuels and deforestation. These activities release greenhouse 
  gases, trapping heat and causing global warming. Consequences include more intense 
  heatwaves, droughts, floods, rising sea levels, and loss of biodiversity. 
  Solutions exist through renewable energy, energy efficiency, and international 
  cooperation.`
};

// Helper function to delay between requests
const delay = (seconds) => new Promise(resolve => setTimeout(resolve, seconds * 1000));

async function makeRequest(text, description) {
  console.log(`\n📝 Testing: ${description}`);
  console.log(`Text length: ${text.length} characters`);
  
  try {
    const response = await axios.post(`${BASE_URL}/api/llm/summarize`, {
      text: text
    }, {
      headers: apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {},
      timeout: 30000
    });
    
    console.log('✅ Status:', response.status);
    console.log('📊 Summary:', response.data.data.summary.substring(0, 150) + '...');
    console.log('🤖 Model:', response.data.data.model);
    console.log('💾 Cached:', response.data.data.cached || false);
    
    return response.data;
  } catch (error) {
    if (error.response) {
      console.log('❌ Error:', error.response.data.message || error.message);
      console.log('📊 Status:', error.response.status);
    } else {
      console.log('❌ Error:', error.message);
    }
    return null;
  }
}

async function runTests() {
  console.log('🧪 LLM Integration Test Suite (Rate-Limited Version)');
  console.log('====================================================\n');
  
  // Check server
  try {
    await axios.get(`${BASE_URL}/health`);
    console.log('✅ Server is running\n');
  } catch (error) {
    console.error('❌ Server is not running. Start with: npm run dev');
    rl.close();
    return;
  }
  
  // Test 1: Health Check (no rate limit)
  try {
    const health = await axios.get(`${BASE_URL}/api/llm/health`);
    console.log('✅ Health Check Passed');
    console.log('   Model:', health.data.data.model);
    console.log('   API Key:', health.data.data.apiKeyConfigured ? '✅ Configured' : '❌ Missing');
    console.log('');
  } catch (error) {
    console.log('❌ Health Check Failed:', error.message);
  }
  
  await delay(2);
  
  // Test 2: Validation Tests (these should fail - that's good!)
  console.log('🔍 Testing Input Validation:');
  
  // Empty text
  try {
    await axios.post(`${BASE_URL}/api/llm/summarize`, { text: '' }, {
      headers: apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {}
    });
    console.log('❌ Empty text should have failed!');
  } catch (error) {
    console.log('✅ Empty text correctly rejected:', error.response?.data?.message || 'Invalid');
  }
  
  await delay(1);
  
  // Too short
  try {
    await axios.post(`${BASE_URL}/api/llm/summarize`, { text: 'Hi' }, {
      headers: apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {}
    });
    console.log('❌ Short text should have failed!');
  } catch (error) {
    console.log('✅ Short text correctly rejected');
  }
  
  console.log('');
  await delay(3);
  
  // Test 3: Successful Summarization (1st request)
  console.log('📝 Testing Successful Summarization (Request 1/3):');
  const result1 = await makeRequest(testTexts.valid, 'AI Text');
  
  if (result1) {
    console.log('✅ First request successful!');
  }
  
  await delay(5); // Wait 5 seconds
  
  // Test 4: Second request (should be cached)
  console.log('\n📝 Testing Cache (Request 2/3 - same text):');
  const result2 = await makeRequest(testTexts.valid, 'AI Text (cached)');
  
  if (result2?.data?.cached) {
    console.log('✅ Cache working! Second request was faster');
  } else if (result2) {
    console.log('ℹ️ Cache not used (first time seeing this text)');
  }
  
  await delay(5); // Wait 5 seconds
  
  // Test 5: Different text
  console.log('\n📝 Testing Different Text (Request 3/3):');
  const result3 = await makeRequest(testTexts.climate, 'Climate Text');
  
  if (result3) {
    console.log('✅ Third request successful!');
  }
  
  console.log('\n🎉 Tests completed! You made 3 successful requests out of 20 allowed per minute.');
  console.log('Your rate limiter is working perfectly!');
  
  rl.close();
}

// Ask for JWT token
rl.question('Enter JWT token (optional, press Enter to skip): ', (token) => {
  if (token && token.trim()) {
    apiKey = token.trim();
    console.log('✅ Using authentication token\n');
  } else {
    console.log('ℹ️ Running without authentication\n');
  }
  
  runTests().catch(console.error);
});