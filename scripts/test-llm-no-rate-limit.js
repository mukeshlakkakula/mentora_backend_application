// scripts/test-llm-no-rate-limit.js
import axios from 'axios';

const BASE_URL = 'http://localhost:5000';
const TOKEN = 'YOUR_TOKEN_HERE'; // Replace with your token

async function testLLM() {
  console.log('🧪 Testing LLM Summarization (No Rate Limiting)\n');
  
  const texts = [
    {
      name: 'AI Summary',
      content: `Artificial intelligence is transforming education by providing personalized 
      learning experiences. AI tutors can adapt to each student's pace, identify knowledge gaps, 
      and offer customized exercises. This technology helps teachers by automating grading and 
      providing insights into student performance. Machine learning algorithms analyze student 
      data to predict difficulties and suggest interventions. The future of education lies in 
      combining human expertise with artificial intelligence.`
    },
    {
      name: 'Climate Change',
      content: `Climate change is one of the most pressing challenges of our time. 
      The Earth's average temperature has risen significantly due to human activities like 
      burning fossil fuels and deforestation. These activities release greenhouse gases, 
      trapping heat and causing global warming. Consequences include more intense heatwaves, 
      droughts, floods, and rising sea levels. However, solutions exist through renewable 
      energy, energy efficiency, and international cooperation.`
    }
  ];

  for (let i = 0; i < texts.length; i++) {
    console.log(`\n📝 Test ${i + 1}: ${texts[i].name}`);
    
    try {
      const response = await axios.post(`${BASE_URL}/api/llm/summarize`, 
        { text: texts[i].content },
        { 
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TOKEN}`
          },
          timeout: 30000
        }
      );
      
      console.log('✅ SUCCESS!');
      console.log('\n📊 Summary:');
      console.log(response.data.data.summary);
      console.log('\n🤖 Model:', response.data.data.model);
      console.log('💾 Cached:', response.data.data.cached);
      console.log('----------------------------------------');
      
    } catch (error) {
      console.log('❌ Error Response:');
      console.log('Status:', error.response?.status);
      console.log('Message:', error.response?.data?.message || error.message);
      
      // Show the clean response (no stack trace)
      if (error.response?.data) {
        console.log('\n📦 Clean Response (No Stack Trace):');
        console.log(JSON.stringify(error.response.data, null, 2));
      }
    }
    
    // Small delay between requests
    if (i < texts.length - 1) {
      console.log('\n⏳ Waiting 2 seconds before next request...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  console.log('\n🎉 Test completed!');
}

// Check server first
async function checkServer() {
  try {
    await axios.get(`${BASE_URL}/health`);
    console.log('✅ Server is running\n');
    testLLM();
  } catch (error) {
    console.error('❌ Server is not running. Start with: npm run dev');
  }
}

checkServer();