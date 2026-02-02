const express = require('express');
const app = express();
const PORT = 3001;

app.use(express.json());

// Simulate success rate (70% success, 30% failure)
let requestCount = 0;

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'Service B' });
});

// Endpoint với random failures để test Retry pattern
app.get('/api/data', (req, res) => {
  requestCount++;
  const shouldFail = Math.random() > 0.7; // 30% fail rate
  
  if (shouldFail) {
    console.log(`[Service B] Request ${requestCount} - FAILED (simulated error)`);
    return res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Simulated failure for testing retry pattern'
    });
  }
  
  console.log(`[Service B] Request ${requestCount} - SUCCESS`);
  res.json({ 
    data: 'Important data from Service B',
    requestId: requestCount,
    timestamp: new Date().toISOString()
  });
});

// Slow endpoint để test timeout và circuit breaker
app.get('/api/slow', async (req, res) => {
  const delay = Math.random() * 5000; // Random delay 0-5 seconds
  console.log(`[Service B] Slow request - will take ${delay.toFixed(0)}ms`);
  
  await new Promise(resolve => setTimeout(resolve, delay));
  
  res.json({ 
    data: 'Slow response',
    delay: delay.toFixed(0) + 'ms'
  });
});

// Heavy computation endpoint để test bulkhead
app.get('/api/heavy', async (req, res) => {
  console.log('[Service B] Heavy computation started');
  
  // Simulate heavy computation
  let result = 0;
  for (let i = 0; i < 1000000000; i++) {
    result += Math.sqrt(i);
  }
  
  console.log('[Service B] Heavy computation completed');
  res.json({ 
    data: 'Heavy computation result',
    result: result
  });
});

// User endpoint để test rate limiting
app.get('/api/users/:id', (req, res) => {
  console.log(`[Service B] Get user ${req.params.id}`);
  res.json({
    id: req.params.id,
    name: `User ${req.params.id}`,
    email: `user${req.params.id}@example.com`
  });
});

app.listen(PORT, () => {
  console.log(`✅ Service B running on http://localhost:${PORT}`);
  console.log(`   - Health: http://localhost:${PORT}/health`);
  console.log(`   - Data: http://localhost:${PORT}/api/data`);
  console.log(`   - Slow: http://localhost:${PORT}/api/slow`);
  console.log(`   - Heavy: http://localhost:${PORT}/api/heavy`);
  console.log(`   - Users: http://localhost:${PORT}/api/users/:id`);
});
