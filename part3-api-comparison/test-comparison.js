const axios = require('axios');

const REST_URL = 'http://localhost:4000';
const GRAPHQL_URL = 'http://localhost:4001/graphql';

console.log('\n========================================');
console.log('API COMPARISON TEST');
console.log('========================================\n');

// ============================================
// SCENARIO 1: Lấy user với tất cả posts và comments
// ============================================
async function scenario1_ComplexNestedData() {
  console.log('\n📊 SCENARIO 1: Lấy User + All Posts + All Comments');
  console.log('--------------------------------------------------');
  
  // REST API - Requires MULTIPLE requests
  console.log('\n1️⃣ REST API:');
  const restStart = Date.now();
  try {
    // Request 1: Get user
    const user = await axios.get(`${REST_URL}/api/users/1`);
    console.log('   ✓ Request 1: GET /api/users/1');
    
    // Request 2: Get user's posts
    const posts = await axios.get(`${REST_URL}/api/users/1/posts`);
    console.log('   ✓ Request 2: GET /api/users/1/posts');
    
    // Request 3-N: Get comments for each post
    const postIds = posts.data.data.map(p => p.id);
    for (const postId of postIds) {
      await axios.get(`${REST_URL}/api/posts/${postId}/comments`);
      console.log(`   ✓ Request ${2 + postIds.indexOf(postId) + 1}: GET /api/posts/${postId}/comments`);
    }
    
    const restDuration = Date.now() - restStart;
    console.log(`   ⏱️  Total: ${postIds.length + 2} requests in ${restDuration}ms`);
    console.log('   ⚠️  Problem: N+1 queries, over-fetching');
  } catch (error) {
    console.log('   ❌ Error:', error.message);
  }
  
  // GraphQL API - SINGLE request
  console.log('\n2️⃣ GraphQL API:');
  const graphqlStart = Date.now();
  try {
    await axios.post(GRAPHQL_URL, {
      query: `
        query {
          user(id: 1) {
            id
            name
            posts {
              id
              title
              comments {
                id
                text
              }
            }
          }
        }
      `
    });
    const graphqlDuration = Date.now() - graphqlStart;
    console.log('   ✓ Single request with nested query');
    console.log(`   ⏱️  Total: 1 request in ${graphqlDuration}ms`);
    console.log('   ✅ Get exactly what you need, no over-fetching!');
  } catch (error) {
    console.log('   ❌ Error:', error.message);
  }
  
  console.log('\n📈 Winner: GraphQL - Single request vs Multiple requests');
}

// ============================================
// SCENARIO 2: Chỉ lấy một vài fields
// ============================================
async function scenario2_SelectiveFields() {
  console.log('\n📊 SCENARIO 2: Chỉ cần name và email của user');
  console.log('--------------------------------------------------');
  
  console.log('\n1️⃣ REST API:');
  try {
    const response = await axios.get(`${REST_URL}/api/users/1`);
    const data = response.data.data;
    console.log('   Response:', data);
    console.log('   ⚠️  Got ALL fields (id, name, email, age) - OVER-FETCHING');
    console.log(`   📦 Payload size: ${JSON.stringify(data).length} bytes`);
  } catch (error) {
    console.log('   ❌ Error:', error.message);
  }
  
  console.log('\n2️⃣ GraphQL API:');
  try {
    const response = await axios.post(GRAPHQL_URL, {
      query: `
        query {
          user(id: 1) {
            name
            email
          }
        }
      `
    });
    const data = response.data.data.user;
    console.log('   Response:', data);
    console.log('   ✅ Got ONLY requested fields (name, email) - NO OVER-FETCHING');
    console.log(`   📦 Payload size: ${JSON.stringify(data).length} bytes`);
  } catch (error) {
    console.log('   ❌ Error:', error.message);
  }
  
  console.log('\n📈 Winner: GraphQL - Fetch exactly what you need');
}

// ============================================
// SCENARIO 3: Mobile app với limited bandwidth
// ============================================
async function scenario3_MobileBandwidth() {
  console.log('\n📊 SCENARIO 3: Mobile App - Optimize Bandwidth');
  console.log('--------------------------------------------------');
  console.log('Mobile cần hiển thị: user name + post titles (không cần comments)');
  
  console.log('\n1️⃣ REST API:');
  try {
    // Get user
    const user = await axios.get(`${REST_URL}/api/users/1`);
    // Get posts
    const posts = await axios.get(`${REST_URL}/api/users/1/posts`);
    
    const totalSize = JSON.stringify(user.data).length + JSON.stringify(posts.data).length;
    console.log(`   📦 Payload: ${totalSize} bytes`);
    console.log('   ⚠️  Got extra data (age, content, etc.) that we don\'t need');
  } catch (error) {
    console.log('   ❌ Error:', error.message);
  }
  
  console.log('\n2️⃣ GraphQL API:');
  try {
    const response = await axios.post(GRAPHQL_URL, {
      query: `
        query {
          user(id: 1) {
            name
            posts {
              title
            }
          }
        }
      `
    });
    
    const totalSize = JSON.stringify(response.data).length;
    console.log(`   📦 Payload: ${totalSize} bytes`);
    console.log('   ✅ Got ONLY what we need - Optimized for mobile!');
  } catch (error) {
    console.log('   ❌ Error:', error.message);
  }
  
  console.log('\n📈 Winner: GraphQL - Reduced bandwidth usage');
}

// ============================================
// SCENARIO 4: When to use gRPC
// ============================================
function scenario4_WhenToUseGRPC() {
  console.log('\n📊 SCENARIO 4: When to use gRPC');
  console.log('--------------------------------------------------');
  console.log('\n✅ gRPC is BEST for:');
  console.log('   1. Microservices internal communication');
  console.log('   2. High-performance requirements (binary protocol)');
  console.log('   3. Real-time streaming (bi-directional)');
  console.log('   4. Polyglot environments (auto code generation)');
  console.log('   5. Strong typing requirements');
  
  console.log('\n❌ DON\'T use gRPC for:');
  console.log('   1. Browser clients (limited support)');
  console.log('   2. Public APIs (REST is more standard)');
  console.log('   3. Simple CRUD apps (overkill)');
  
  console.log('\n💡 Example use case:');
  console.log('   Service A (Node.js) <--gRPC--> Service B (Python)');
  console.log('   - High throughput: 10,000 req/sec');
  console.log('   - Streaming: Real-time data sync');
  console.log('   - Type-safe: Proto definitions');
}

// ============================================
// SUMMARY COMPARISON
// ============================================
function printSummary() {
  console.log('\n\n========================================');
  console.log('📊 SUMMARY COMPARISON');
  console.log('========================================\n');
  
  console.log('┌─────────────────┬────────────┬────────────┬─────────────┐');
  console.log('│ Feature         │ REST       │ gRPC       │ GraphQL     │');
  console.log('├─────────────────┼────────────┼────────────┼─────────────┤');
  console.log('│ Speed           │ Good       │ Excellent  │ Good        │');
  console.log('│ Payload Size    │ Medium     │ Small      │ Optimized   │');
  console.log('│ Over-fetching   │ Yes ❌     │ No ✅      │ No ✅       │');
  console.log('│ N+1 Problem     │ Yes ❌     │ No ✅      │ No ✅       │');
  console.log('│ Browser Support │ Excellent  │ Poor       │ Good        │');
  console.log('│ Type Safety     │ No ❌      │ Yes ✅     │ Yes ✅      │');
  console.log('│ Streaming       │ Limited    │ Excellent  │ Limited     │');
  console.log('│ Learning Curve  │ Easy       │ Hard       │ Medium      │');
  console.log('│ Caching         │ Easy       │ Hard       │ Hard        │');
  console.log('└─────────────────┴────────────┴────────────┴─────────────┘');
  
  console.log('\n🎯 USE CASE RECOMMENDATIONS:\n');
  
  console.log('✅ Use REST when:');
  console.log('   - Building public APIs');
  console.log('   - Simple CRUD operations');
  console.log('   - Need browser compatibility');
  console.log('   - Caching is important');
  console.log('   - Team is familiar with REST\n');
  
  console.log('✅ Use gRPC when:');
  console.log('   - Internal microservices communication');
  console.log('   - High performance required');
  console.log('   - Real-time streaming needed');
  console.log('   - Polyglot environment (multi-language)');
  console.log('   - Type safety is critical\n');
  
  console.log('✅ Use GraphQL when:');
  console.log('   - Complex data relationships');
  console.log('   - Multiple client types (web, mobile, etc.)');
  console.log('   - Need to optimize bandwidth (mobile)');
  console.log('   - Rapid frontend development');
  console.log('   - Avoid over-fetching/under-fetching\n');
  
  console.log('========================================\n');
}

// ============================================
// Run all scenarios
// ============================================
async function runComparison() {
  console.log('Make sure all servers are running:');
  console.log('  - REST API: http://localhost:4000');
  console.log('  - gRPC API: localhost:5000');
  console.log('  - GraphQL API: http://localhost:4001/graphql\n');
  
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  try {
    await scenario1_ComplexNestedData();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await scenario2_SelectiveFields();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await scenario3_MobileBandwidth();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    scenario4_WhenToUseGRPC();
    
    printSummary();
    
    console.log('✅ Comparison completed!\n');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.log('\nMake sure all servers are running:');
    console.log('  npm run start:rest');
    console.log('  npm run start:grpc');
    console.log('  npm run start:graphql');
  }
}

runComparison();
