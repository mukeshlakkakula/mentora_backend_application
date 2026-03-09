// scripts/test-now.js
import axios from 'axios';

const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5YWVlMDRjZWYxMGU1NWRiY2Y3YWE1MyIsImVtYWlsIjoidGVzdEBleGFtcGxlLmNvbSIsInJvbGUiOiJwYXJlbnQiLCJuYW1lIjoiVGVzdCBVc2VyIiwiaWF0IjoxNzczMDY4NDIzLCJleHAiOjE3NzM2NzMyMjN9.KeYUvh0ejX-eG8g1h646MqY9bXe7OYYCvFikWXgm73Y';

async function test() {
  console.log('🚀 Testing LLM Summarization (Single Request)\n');
  
  const text = `Artificial intelligence is revolutionizing education by providing personalized 
  learning experiences. AI tutors can adapt to each student's pace, identify knowledge gaps, 
  and offer customized exercises. This technology helps teachers by automating grading and 
  providing insights into student performance. The key is using AI to enhance, not replace, 
  human instruction.`;

  try {
    const response = await axios.post('http://localhost:5000/api/llm/summarize', 
      { text },
      { headers: { 'Authorization': `Bearer ${TOKEN}` } }
    );
    
    console.log('✅ SUCCESS!');
    console.log('\n📝 Summary:');
    console.log(response.data.data.summary);
    console.log('\n🤖 Model:', response.data.data.model);
    
  } catch (error) {
    if (error.response?.status === 429) {
      console.log('⏳ Still rate limited. Please wait 1 minute and try again.');
      console.log('Current time:', new Date().toLocaleTimeString());
    } else {
      console.log('❌ Error:', error.response?.data?.message || error.message);
    }
  }
}

console.log('⏰ Current time:', new Date().toLocaleTimeString());
console.log('Try again at:', new Date(Date.now() + 60000).toLocaleTimeString());
console.log('');

// Ask user to confirm they've waited
import readline from 'readline';
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Have you waited 1 minute? (yes/no): ', (answer) => {
  if (answer.toLowerCase() === 'yes') {
    test();
  } else {
    console.log('Please wait 1 minute and try again.');
  }
  rl.close();
});