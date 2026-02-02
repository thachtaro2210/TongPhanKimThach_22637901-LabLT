const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_PATH = path.join(__dirname, 'proto', 'user.proto');
const PORT = 5000;

// Load proto file
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

const userProto = grpc.loadPackageDefinition(packageDefinition).user;

// Mock database (same as REST API)
const users = [
  { id: 1, name: 'John Doe', email: 'john@example.com', age: 30 },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', age: 25 },
  { id: 3, name: 'Bob Johnson', email: 'bob@example.com', age: 35 }
];

const posts = [
  { id: 1, userId: 1, title: 'First Post', content: 'This is my first post' },
  { id: 2, userId: 1, title: 'Second Post', content: 'Another post' },
  { id: 3, userId: 2, title: 'Jane Post', content: 'Hello world' },
  { id: 4, userId: 3, title: 'Bob Post', content: 'Greetings' }
];

const comments = [
  { id: 1, postId: 1, text: 'Great post!', author: 'Alice' },
  { id: 2, postId: 1, text: 'Thanks for sharing', author: 'Charlie' },
  { id: 3, postId: 2, text: 'Interesting', author: 'David' },
  { id: 4, postId: 3, text: 'Nice!', author: 'Eve' }
];

// ============================================
// gRPC Service Implementation
// ============================================

// Get single user
function getUser(call, callback) {
  const userId = call.request.id;
  console.log(`[gRPC] GetUser(${userId})`);
  
  const user = users.find(u => u.id === userId);
  
  if (!user) {
    return callback({
      code: grpc.status.NOT_FOUND,
      message: 'User not found'
    });
  }
  
  callback(null, user);
}

// Get user with all posts and comments (single request!)
function getUserWithPosts(call, callback) {
  const userId = call.request.id;
  console.log(`[gRPC] GetUserWithPosts(${userId}) - SINGLE REQUEST for all data!`);
  
  const user = users.find(u => u.id === userId);
  
  if (!user) {
    return callback({
      code: grpc.status.NOT_FOUND,
      message: 'User not found'
    });
  }
  
  // Get user's posts
  const userPosts = posts.filter(p => p.userId === userId);
  
  // Get comments for each post
  const postsWithComments = userPosts.map(post => ({
    ...post,
    comments: comments.filter(c => c.postId === post.id)
  }));
  
  callback(null, {
    ...user,
    posts: postsWithComments
  });
}

// Server streaming: Stream all users
function streamUsers(call) {
  console.log('[gRPC] StreamUsers - Server streaming');
  
  users.forEach((user, index) => {
    setTimeout(() => {
      console.log(`[gRPC] Streaming user ${user.id}: ${user.name}`);
      call.write(user);
      
      if (index === users.length - 1) {
        call.end();
      }
    }, index * 500); // Stream mỗi 500ms
  });
}

// Create new user
function createUser(call, callback) {
  console.log('[gRPC] CreateUser');
  
  const newUser = {
    id: users.length + 1,
    name: call.request.name,
    email: call.request.email,
    age: call.request.age
  };
  
  users.push(newUser);
  callback(null, newUser);
}

// Bi-directional streaming
function streamChat(call) {
  console.log('[gRPC] StreamChat - Bi-directional streaming started');
  
  call.on('data', (message) => {
    console.log(`[gRPC] Received: ${message.user}: ${message.message}`);
    
    // Echo back with server response
    call.write({
      user: 'Server',
      message: `Echo: ${message.message}`,
      timestamp: Date.now()
    });
  });
  
  call.on('end', () => {
    console.log('[gRPC] StreamChat ended');
    call.end();
  });
}

// ============================================
// Start gRPC Server
// ============================================
function main() {
  const server = new grpc.Server();
  
  server.addService(userProto.UserService.service, {
    GetUser: getUser,
    GetUserWithPosts: getUserWithPosts,
    StreamUsers: streamUsers,
    CreateUser: createUser,
    StreamChat: streamChat
  });
  
  server.bindAsync(
    `0.0.0.0:${PORT}`,
    grpc.ServerCredentials.createInsecure(),
    (error, port) => {
      if (error) {
        console.error('Failed to start gRPC server:', error);
        return;
      }
      console.log(`✅ gRPC Server running on port ${port}`);
      console.log(`   Services available:`);
      console.log(`   - GetUser(id)`);
      console.log(`   - GetUserWithPosts(id) - Single request for user + posts + comments!`);
      console.log(`   - StreamUsers() - Server streaming`);
      console.log(`   - CreateUser(name, email, age)`);
      console.log(`   - StreamChat() - Bi-directional streaming`);
    }
  );
}

main();
