const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_PATH = path.join(__dirname, 'proto', 'user.proto');
const SERVER_ADDRESS = 'localhost:5000';

// Load proto
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

const userProto = grpc.loadPackageDefinition(packageDefinition).user;

// Create client
const client = new userProto.UserService(
  SERVER_ADDRESS,
  grpc.credentials.createInsecure()
);

// ============================================
// Test Functions
// ============================================

// Test 1: Get single user
function testGetUser() {
  return new Promise((resolve, reject) => {
    console.log('\n--- Test GetUser ---');
    client.GetUser({ id: 1 }, (error, response) => {
      if (error) {
        console.error('Error:', error.message);
        reject(error);
      } else {
        console.log('Response:', response);
        resolve(response);
      }
    });
  });
}

// Test 2: Get user with posts (single request!)
function testGetUserWithPosts() {
  return new Promise((resolve, reject) => {
    console.log('\n--- Test GetUserWithPosts (Single Request!) ---');
    const start = Date.now();
    
    client.GetUserWithPosts({ id: 1 }, (error, response) => {
      const duration = Date.now() - start;
      
      if (error) {
        console.error('Error:', error.message);
        reject(error);
      } else {
        console.log('Response:', JSON.stringify(response, null, 2));
        console.log(`✅ Got user + ${response.posts.length} posts + all comments in ${duration}ms (SINGLE REQUEST!)`);
        resolve(response);
      }
    });
  });
}

// Test 3: Server streaming
function testStreamUsers() {
  return new Promise((resolve, reject) => {
    console.log('\n--- Test StreamUsers (Server Streaming) ---');
    const call = client.StreamUsers({});
    const users = [];
    
    call.on('data', (user) => {
      console.log('Received user:', user);
      users.push(user);
    });
    
    call.on('end', () => {
      console.log(`✅ Stream ended. Received ${users.length} users`);
      resolve(users);
    });
    
    call.on('error', (error) => {
      console.error('Stream error:', error.message);
      reject(error);
    });
  });
}

// Test 4: Create user
function testCreateUser() {
  return new Promise((resolve, reject) => {
    console.log('\n--- Test CreateUser ---');
    client.CreateUser(
      { name: 'Alice Cooper', email: 'alice@example.com', age: 28 },
      (error, response) => {
        if (error) {
          console.error('Error:', error.message);
          reject(error);
        } else {
          console.log('Created user:', response);
          resolve(response);
        }
      }
    );
  });
}

// Test 5: Bi-directional streaming
function testStreamChat() {
  return new Promise((resolve, reject) => {
    console.log('\n--- Test StreamChat (Bi-directional Streaming) ---');
    const call = client.StreamChat();
    
    // Listen for responses
    call.on('data', (message) => {
      console.log(`Received: ${message.user}: ${message.message}`);
    });
    
    call.on('end', () => {
      console.log('✅ Chat stream ended');
      resolve();
    });
    
    call.on('error', (error) => {
      console.error('Chat error:', error.message);
      reject(error);
    });
    
    // Send messages
    const messages = [
      { user: 'Client1', message: 'Hello!', timestamp: Date.now() },
      { user: 'Client1', message: 'How are you?', timestamp: Date.now() },
      { user: 'Client1', message: 'Goodbye!', timestamp: Date.now() }
    ];
    
    messages.forEach((msg, index) => {
      setTimeout(() => {
        console.log(`Sending: ${msg.user}: ${msg.message}`);
        call.write(msg);
        
        if (index === messages.length - 1) {
          setTimeout(() => call.end(), 1000);
        }
      }, index * 1000);
    });
  });
}

// ============================================
// Run all tests
// ============================================
async function runTests() {
  console.log('🚀 Testing gRPC Client...\n');
  
  try {
    await testGetUser();
    await testGetUserWithPosts();
    await testStreamUsers();
    await testCreateUser();
    await testStreamChat();
    
    console.log('\n✅ All gRPC tests completed!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  setTimeout(runTests, 1000); // Wait for server to start
}

module.exports = { client };
