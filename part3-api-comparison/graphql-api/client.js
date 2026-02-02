const axios = require('axios');

const GRAPHQL_URL = 'http://localhost:4001/graphql';

async function query(gql) {
  const response = await axios.post(GRAPHQL_URL, { query: gql });
  return response.data;
}

async function testGetUser() {
  console.log('\n--- Test: Get User ---');
  const result = await query(`
    query {
      user(id: 1) {
        id
        name
        email
        age
      }
    }
  `);
  console.log('Result:', JSON.stringify(result, null, 2));
}

async function testGetUserWithPostsAndComments() {
  console.log('\n--- Test: Get User with Posts and Comments (SINGLE REQUEST!) ---');
  const start = Date.now();
  
  const result = await query(`
    query {
      user(id: 1) {
        id
        name
        email
        posts {
          id
          title
          content
          comments {
            id
            text
            author
          }
        }
      }
    }
  `);
  
  const duration = Date.now() - start;
  console.log('Result:', JSON.stringify(result, null, 2));
  console.log(`✅ Got user + posts + comments in ${duration}ms (SINGLE REQUEST!)`);
}

async function testGetOnlyWhatYouNeed() {
  console.log('\n--- Test: Get Only What You Need (No Over-fetching!) ---');
  
  // Chỉ lấy name và email, không lấy age hay posts
  const result = await query(`
    query {
      user(id: 1) {
        name
        email
      }
    }
  `);
  
  console.log('Result:', JSON.stringify(result, null, 2));
  console.log('✅ Got exactly what we asked for (name, email) - No over-fetching!');
}

async function testSearchUsers() {
  console.log('\n--- Test: Search Users ---');
  const result = await query(`
    query {
      searchUsers(name: "John") {
        id
        name
        email
      }
    }
  `);
  console.log('Result:', JSON.stringify(result, null, 2));
}

async function testCreateUser() {
  console.log('\n--- Test: Create User ---');
  const result = await query(`
    mutation {
      createUser(name: "Alice Cooper", email: "alice@example.com", age: 28) {
        id
        name
        email
        age
      }
    }
  `);
  console.log('Result:', JSON.stringify(result, null, 2));
}

async function testComplexNestedQuery() {
  console.log('\n--- Test: Complex Nested Query ---');
  const result = await query(`
    query {
      users {
        name
        posts {
          title
          comments {
            text
            author
          }
        }
      }
    }
  `);
  console.log('Result:', JSON.stringify(result, null, 2));
  console.log('✅ Got all users with their posts and comments - SINGLE REQUEST!');
}

async function runTests() {
  console.log('🚀 Testing GraphQL Client...\n');
  
  try {
    await testGetUser();
    await testGetUserWithPostsAndComments();
    await testGetOnlyWhatYouNeed();
    await testSearchUsers();
    await testCreateUser();
    await testComplexNestedQuery();
    
    console.log('\n✅ All GraphQL tests completed!');
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.log('\nMake sure GraphQL server is running:');
    console.log('  npm run start:graphql');
  }
}

if (require.main === module) {
  setTimeout(runTests, 1000);
}

module.exports = { query };
