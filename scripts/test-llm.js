// scripts/test-llm.js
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
  short: 'Too short',
  
  medium: `Artificial intelligence (AI) is transforming the way we live and work. 
  From healthcare to finance, AI systems are helping humans make better decisions 
  and automate repetitive tasks. Machine learning, a subset of AI, enables computers 
  to learn from data without being explicitly programmed. Deep learning, which uses 
  neural networks with multiple layers, has led to breakthroughs in image recognition, 
  natural language processing, and game playing. However, AI also raises important 
  ethical questions about privacy, bias, and the future of work. As AI systems become 
  more powerful, it's crucial to ensure they are developed responsibly and for the 
  benefit of all humanity.`,

  long: `Climate change is one of the most pressing challenges of our time. 
  The Earth's average temperature has risen significantly since the pre-industrial era, 
  primarily due to human activities such as burning fossil fuels, deforestation, and 
  industrial processes. These activities release greenhouse gases like carbon dioxide, 
  methane, and nitrous oxide into the atmosphere, trapping heat and causing global warming.
  
  The consequences of climate change are already visible: more frequent and intense 
  heatwaves, droughts, floods, and storms; rising sea levels threatening coastal 
  communities; loss of biodiversity as ecosystems struggle to adapt; and impacts on 
  food security and human health. The scientific consensus is clear: we must act urgently 
  to reduce emissions and adapt to the changes already underway.
  
  The good news is that solutions exist. Renewable energy sources like solar and wind 
  power are becoming cheaper and more efficient. Energy efficiency improvements can 
  reduce demand. Electric vehicles are replacing fossil fuel-powered transportation. 
  Reforestation and sustainable agriculture can sequester carbon. International 
  agreements like the Paris Accord provide frameworks for global cooperation.
  
  However, transition requires political will, economic investment, and behavioral 
  change at all levels. Individuals can reduce their carbon footprint by using less 
  energy, choosing sustainable products, and supporting climate-friendly policies. 
  Businesses can innovate and adopt sustainable practices. Governments can implement 
  policies that price carbon, invest in green infrastructure, and protect vulnerable 
  communities. The window of opportunity is narrowing, but with collective action, 
  we can still create a sustainable future for generations to come.`,

  html: `<h1>HTML Content</h1><p>This is a paragraph with <strong>bold</strong> text.</p>`,

  code: `function calculateSum(a, b) {
    return a + b;
  }
  
  const result = calculateSum(5, 10);
  console.log('The sum is:', result);`
};

async function testEndpoint(text, description) {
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
    console.log('📊 Summary:', response.data.data.summary);
    console.log('🤖 Model:', response.data.data.model);
    console.log('💾 Cached:', response.data.data.cached || false);
    
    return response.data;
  } catch (error) {
    console.error('❌ Error:', error.response?.data?.message || error.message);
    if (error.response?.data) {
      console.log('Details:', JSON.stringify(error.response.data, null, 2));
    }
    return null;
  }
}

async function testHealth() {
  console.log('\n🏥 Testing Health Endpoint...');
  try {
    const response = await axios.get(`${BASE_URL}/api/llm/health`);
    console.log('✅ Health:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Health check failed:', error.response?.data || error.message);
    return null;
  }
}

async function testRateLimiting() {
  console.log('\n⏱️ Testing Rate Limiting (making 25 rapid requests)...');
  
  const start = Date.now();
  let successCount = 0;
  let rateLimitCount = 0;
  
  for (let i = 0; i < 25; i++) {
    try {
      const response = await axios.post(`${BASE_URL}/api/llm/summarize`, {
        text: testTexts.medium
      }, {
        headers: apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {},
        timeout: 5000
      });
      successCount++;
      process.stdout.write('.');
    } catch (error) {
      if (error.response?.status === 429) {
        rateLimitCount++;
        process.stdout.write('R');
      } else {
        process.stdout.write('E');
      }
    }
    
    // Small delay to avoid overwhelming
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  const duration = (Date.now() - start) / 1000;
  console.log(`\n✅ Success: ${successCount}, Rate Limited: ${rateLimitCount}, Time: ${duration}s`);
}

async function testValidation() {
  console.log('\n🔍 Testing Input Validation...');
  
  // Test empty text
  console.log('\n1. Empty text:');
  await testEndpoint('', 'Empty text');
  
  // Test too short text
  console.log('\n2. Too short text:');
  await testEndpoint('Hi', 'Too short');
  
  // Test very long text (generate 15000 chars)
  console.log('\n3. Too long text:');
  const longText = 'a'.repeat(15000);
  await testEndpoint(longText, '15000 characters');
  
  // Test non-string input (simulated - will fail validation)
  console.log('\n4. Invalid input (simulated - would fail validation)');
}

async function runTests() {
  console.log('🧪 LLM Integration Test Suite');
  console.log('============================\n');
  
  // Check if server is running
  try {
    await axios.get(`${BASE_URL}/health`);
    console.log('✅ Server is running\n');
  } catch (error) {
    console.error('❌ Server is not running. Please start with: npm run dev');
    rl.close();
    return;
  }
  
  // Test health endpoint
  await testHealth();
  
  // Test validation
  await testValidation();
  
  // Test with medium text
  await testEndpoint(testTexts.medium, 'Medium text (climate change)');
  
  // Test with long text
  await testEndpoint(testTexts.long, 'Long text (climate change detailed)');
  
  // Test with HTML content
  await testEndpoint(testTexts.html, 'HTML content');
  
  // Test with code
  await testEndpoint(testTexts.code, 'Code snippet');
  
  // Test caching (should be faster second time)
  console.log('\n🔄 Testing Caching...');
  console.log('First request:');
  const first = await testEndpoint(testTexts.medium, 'First request');
  console.log('Second request (should be cached):');
  const second = await testEndpoint(testTexts.medium, 'Second request');
  
  // Test rate limiting
  await testRateLimiting();
  
  console.log('\n🎉 All tests completed!');
  rl.close();
}

// Ask for API key if needed for authenticated endpoints
rl.question('Enter JWT token (optional, press Enter to skip): ', (token) => {
  if (token && token.trim()) {
    apiKey = token.trim();
    console.log('✅ Using authentication token');
  } else {
    console.log('ℹ️ Running without authentication (public endpoints only)');
  }
  
  runTests().catch(console.error);
});