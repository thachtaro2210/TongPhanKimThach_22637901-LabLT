const axios = require('axios');

const SERVICE_A_URL = 'http://localhost:3000';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testRetryPattern() {
  console.log('\n========================================');
  console.log('TEST 1: RETRY PATTERN');
  console.log('========================================');
  console.log('Gọi endpoint có 30% fail rate, sẽ tự động retry nếu fail\n');
  
  try {
    const response = await axios.get(`${SERVICE_A_URL}/retry-demo`);
    console.log('✅ Success:', response.data);
  } catch (error) {
    console.log('❌ Failed:', error.response?.data || error.message);
  }
  
  await sleep(2000);
}

async function testCircuitBreaker() {
  console.log('\n========================================');
  console.log('TEST 2: CIRCUIT BREAKER PATTERN');
  console.log('========================================');
  console.log('Gọi slow endpoint nhiều lần để trigger circuit breaker\n');
  
  for (let i = 1; i <= 10; i++) {
    console.log(`\n--- Request ${i}/10 ---`);
    try {
      const response = await axios.get(`${SERVICE_A_URL}/circuit-breaker-demo`);
      console.log('✅ Success:', response.data);
    } catch (error) {
      console.log('❌ Failed:', error.response?.data || error.message);
    }
    await sleep(500);
  }
  
  // Check circuit status
  console.log('\n--- Circuit Status ---');
  const status = await axios.get(`${SERVICE_A_URL}/circuit-status`);
  console.log(status.data);
  
  await sleep(2000);
}

async function testRateLimiter() {
  console.log('\n========================================');
  console.log('TEST 3: RATE LIMITER PATTERN');
  console.log('========================================');
  console.log('Gọi 15 requests liên tục (limit: 10 requests/minute, max 2 concurrent)\n');
  
  const requests = [];
  for (let i = 1; i <= 15; i++) {
    requests.push(
      axios.get(`${SERVICE_A_URL}/rate-limiter-demo/${i}`)
        .then(response => {
          console.log(`✅ Request ${i}: Success`);
          return response.data;
        })
        .catch(error => {
          console.log(`❌ Request ${i}: ${error.response?.data?.message || error.message}`);
        })
    );
  }
  
  await Promise.all(requests);
  await sleep(2000);
}

async function testBulkhead() {
  console.log('\n========================================');
  console.log('TEST 4: BULKHEAD PATTERN');
  console.log('========================================');
  console.log('Test resource isolation với các pools khác nhau\n');
  
  // Gọi heavy pool (sẽ chậm)
  console.log('--- Heavy Pool (1 concurrent) ---');
  const heavy1 = axios.get(`${SERVICE_A_URL}/bulkhead-demo/heavy`)
    .then(r => console.log('✅ Heavy 1 done'));
  const heavy2 = axios.get(`${SERVICE_A_URL}/bulkhead-demo/heavy`)
    .then(r => console.log('✅ Heavy 2 done'));
  
  await sleep(1000);
  
  // Critical pool vẫn hoạt động bình thường (không bị block bởi heavy pool)
  console.log('\n--- Critical Pool (5 concurrent) - Should work fast ---');
  const critical1 = axios.get(`${SERVICE_A_URL}/bulkhead-demo/critical`)
    .then(r => console.log('✅ Critical 1 done'));
  const critical2 = axios.get(`${SERVICE_A_URL}/bulkhead-demo/critical`)
    .then(r => console.log('✅ Critical 2 done'));
  
  await Promise.all([heavy1, heavy2, critical1, critical2]);
  await sleep(2000);
}

async function testCombined() {
  console.log('\n========================================');
  console.log('TEST 5: COMBINED PATTERNS');
  console.log('========================================');
  console.log('Sử dụng Rate Limiter + Circuit Breaker + Retry cùng lúc\n');
  
  for (let i = 1; i <= 5; i++) {
    console.log(`\n--- Combined Request ${i}/5 ---`);
    try {
      const response = await axios.get(`${SERVICE_A_URL}/combined-demo`);
      console.log('✅ Success:', response.data.pattern);
    } catch (error) {
      console.log('❌ Failed:', error.response?.data || error.message);
    }
    await sleep(1000);
  }
}

async function runAllTests() {
  console.log('🚀 Starting Fault Tolerance Tests...\n');
  console.log('Make sure Service A and Service B are running!');
  console.log('Run: npm start\n');
  
  await sleep(2000);
  
  try {
    await testRetryPattern();
    await testCircuitBreaker();
    await testRateLimiter();
    await testBulkhead();
    await testCombined();
    
    console.log('\n========================================');
    console.log('✅ ALL TESTS COMPLETED');
    console.log('========================================\n');
  } catch (error) {
    console.error('\n❌ Error running tests:', error.message);
    console.log('\nMake sure both services are running:');
    console.log('  npm run start:service-a');
    console.log('  npm run start:service-b');
  }
}

runAllTests();
