const express = require('express');
const axios = require('axios');
const CircuitBreaker = require('opossum');
const Bottleneck = require('bottleneck');
const retry = require('async-retry');

const app = express();
const PORT = 3000;
const SERVICE_B_URL = 'http://localhost:3001';

app.use(express.json());

// ============================================
// 1. RETRY PATTERN
// ============================================
async function callServiceBWithRetry() {
  return await retry(
    async (bail) => {
      console.log('[Service A - Retry] Attempting to call Service B...');
      const response = await axios.get(`${SERVICE_B_URL}/api/data`);
      return response.data;
    },
    {
      retries: 3,              // Retry 3 lần
      factor: 2,               // Exponential backoff factor
      minTimeout: 1000,        // Wait 1s trước retry đầu tiên
      maxTimeout: 5000,        // Max wait time
      onRetry: (error, attempt) => {
        console.log(`[Service A - Retry] Attempt ${attempt} failed: ${error.message}`);
      }
    }
  );
}

app.get('/retry-demo', async (req, res) => {
  try {
    const result = await callServiceBWithRetry();
    res.json({
      pattern: 'Retry',
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      pattern: 'Retry',
      success: false,
      error: error.message,
      message: 'Failed after all retries'
    });
  }
});

// ============================================
// 2. CIRCUIT BREAKER PATTERN
// ============================================
const circuitBreakerOptions = {
  timeout: 3000,              // Timeout sau 3s
  errorThresholdPercentage: 50, // Open circuit khi >50% requests fail
  resetTimeout: 10000,        // Thử lại sau 10s (HALF_OPEN state)
  rollingCountTimeout: 10000, // Time window để tính error rate
  rollingCountBuckets: 10,    // Số buckets trong window
  name: 'ServiceBCircuit'
};

async function callServiceBSlow() {
  const response = await axios.get(`${SERVICE_B_URL}/api/slow`);
  return response.data;
}

const circuitBreaker = new CircuitBreaker(callServiceBSlow, circuitBreakerOptions);

// Event listeners
circuitBreaker.on('open', () => {
  console.log('[Circuit Breaker] Circuit OPENED - Too many failures!');
});

circuitBreaker.on('halfOpen', () => {
  console.log('[Circuit Breaker] Circuit HALF-OPEN - Testing if service recovered');
});

circuitBreaker.on('close', () => {
  console.log('[Circuit Breaker] Circuit CLOSED - Service is healthy');
});

circuitBreaker.on('failure', (error) => {
  console.log('[Circuit Breaker] Request FAILED:', error.message);
});

circuitBreaker.on('success', () => {
  console.log('[Circuit Breaker] Request SUCCESS');
});

app.get('/circuit-breaker-demo', async (req, res) => {
  try {
    const result = await circuitBreaker.fire();
    res.json({
      pattern: 'Circuit Breaker',
      success: true,
      state: circuitBreaker.opened ? 'OPEN' : 'CLOSED',
      data: result
    });
  } catch (error) {
    res.status(503).json({
      pattern: 'Circuit Breaker',
      success: false,
      state: circuitBreaker.opened ? 'OPEN' : 'CLOSED',
      error: error.message,
      message: circuitBreaker.opened 
        ? 'Circuit is OPEN - Service is unavailable'
        : 'Request failed'
    });
  }
});

app.get('/circuit-status', (req, res) => {
  res.json({
    name: circuitBreaker.name,
    state: circuitBreaker.opened ? 'OPEN' : (circuitBreaker.halfOpen ? 'HALF_OPEN' : 'CLOSED'),
    stats: circuitBreaker.stats
  });
});

// ============================================
// 3. RATE LIMITER PATTERN
// ============================================
const rateLimiter = new Bottleneck({
  maxConcurrent: 2,      // Max 2 requests cùng lúc
  minTime: 1000,         // Min 1s giữa mỗi request
  reservoir: 10,         // Max 10 requests
  reservoirRefreshAmount: 10,
  reservoirRefreshInterval: 60000 // Refresh mỗi 60s
});

rateLimiter.on('failed', (error, jobInfo) => {
  console.log(`[Rate Limiter] Request failed: ${error.message}`);
  if (jobInfo.retryCount < 2) {
    console.log(`[Rate Limiter] Retrying in ${1000}ms...`);
    return 1000; // Retry after 1s
  }
});

rateLimiter.on('queued', () => {
  console.log('[Rate Limiter] Request queued');
});

async function callUserAPI(userId) {
  return await axios.get(`${SERVICE_B_URL}/api/users/${userId}`);
}

app.get('/rate-limiter-demo/:userId', async (req, res) => {
  try {
    const result = await rateLimiter.schedule(() => callUserAPI(req.params.userId));
    res.json({
      pattern: 'Rate Limiter',
      success: true,
      data: result.data,
      counts: rateLimiter.counts()
    });
  } catch (error) {
    res.status(429).json({
      pattern: 'Rate Limiter',
      success: false,
      error: error.message,
      message: 'Rate limit exceeded'
    });
  }
});

// ============================================
// 4. BULKHEAD PATTERN
// ============================================
// Tạo riêng limiter cho từng resource pool
const criticalPool = new Bottleneck({
  maxConcurrent: 5,      // Critical tasks có 5 concurrent slots
  minTime: 100
});

const normalPool = new Bottleneck({
  maxConcurrent: 2,      // Normal tasks có 2 concurrent slots
  minTime: 200
});

const heavyPool = new Bottleneck({
  maxConcurrent: 1,      // Heavy tasks chỉ 1 concurrent slot
  minTime: 500
});

async function heavyComputation() {
  const response = await axios.get(`${SERVICE_B_URL}/api/heavy`);
  return response.data;
}

app.get('/bulkhead-demo/critical', async (req, res) => {
  try {
    const result = await criticalPool.schedule(() => 
      axios.get(`${SERVICE_B_URL}/api/data`)
    );
    res.json({
      pattern: 'Bulkhead - Critical Pool',
      success: true,
      data: result.data,
      poolStats: criticalPool.counts()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/bulkhead-demo/normal', async (req, res) => {
  try {
    const result = await normalPool.schedule(() => 
      axios.get(`${SERVICE_B_URL}/api/data`)
    );
    res.json({
      pattern: 'Bulkhead - Normal Pool',
      success: true,
      data: result.data,
      poolStats: normalPool.counts()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/bulkhead-demo/heavy', async (req, res) => {
  try {
    const result = await heavyPool.schedule(heavyComputation);
    res.json({
      pattern: 'Bulkhead - Heavy Pool',
      success: true,
      data: result,
      poolStats: heavyPool.counts()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// COMBINED DEMO - Sử dụng tất cả patterns
// ============================================
app.get('/combined-demo', async (req, res) => {
  try {
    // Use rate limiter -> circuit breaker -> retry
    const result = await rateLimiter.schedule(async () => {
      return await retry(
        async () => {
          return await circuitBreaker.fire();
        },
        { retries: 2, minTimeout: 1000 }
      );
    });
    
    res.json({
      pattern: 'Combined (Rate Limiter + Circuit Breaker + Retry)',
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      pattern: 'Combined',
      success: false,
      error: error.message
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'Service A' });
});

// Root endpoint với instructions
app.get('/', (req, res) => {
  res.json({
    service: 'Service A - Fault Tolerance Demo',
    endpoints: {
      'Retry Pattern': 'GET /retry-demo',
      'Circuit Breaker': 'GET /circuit-breaker-demo',
      'Circuit Status': 'GET /circuit-status',
      'Rate Limiter': 'GET /rate-limiter-demo/:userId',
      'Bulkhead Critical': 'GET /bulkhead-demo/critical',
      'Bulkhead Normal': 'GET /bulkhead-demo/normal',
      'Bulkhead Heavy': 'GET /bulkhead-demo/heavy',
      'Combined Demo': 'GET /combined-demo',
      'Health': 'GET /health'
    }
  });
});

app.listen(PORT, () => {
  console.log(`✅ Service A running on http://localhost:${PORT}`);
  console.log(`   Test endpoints:`);
  console.log(`   - Retry: http://localhost:${PORT}/retry-demo`);
  console.log(`   - Circuit Breaker: http://localhost:${PORT}/circuit-breaker-demo`);
  console.log(`   - Rate Limiter: http://localhost:${PORT}/rate-limiter-demo/123`);
  console.log(`   - Bulkhead: http://localhost:${PORT}/bulkhead-demo/critical`);
  console.log(`   - Combined: http://localhost:${PORT}/combined-demo`);
});
