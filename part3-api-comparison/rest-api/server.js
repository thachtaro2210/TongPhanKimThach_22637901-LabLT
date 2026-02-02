const express = require('express');
const app = express();
const PORT = 4000;

app.use(express.json());

// Mock database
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
// REST ENDPOINTS
// ============================================

// Get all users
app.get('/api/users', (req, res) => {
  console.log('[REST] GET /api/users');
  res.json({ 
    success: true, 
    count: users.length,
    data: users 
  });
});

// Get user by ID
app.get('/api/users/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  console.log(`[REST] GET /api/users/${userId}`);
  
  const user = users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ 
      success: false, 
      error: 'User not found' 
    });
  }
  
  res.json({ 
    success: true, 
    data: user 
  });
});

// Create new user
app.post('/api/users', (req, res) => {
  console.log('[REST] POST /api/users');
  
  const newUser = {
    id: users.length + 1,
    name: req.body.name,
    email: req.body.email,
    age: req.body.age
  };
  
  users.push(newUser);
  
  res.status(201).json({ 
    success: true, 
    data: newUser 
  });
});

// Get user's posts
app.get('/api/users/:id/posts', (req, res) => {
  const userId = parseInt(req.params.id);
  console.log(`[REST] GET /api/users/${userId}/posts`);
  
  const userPosts = posts.filter(p => p.userId === userId);
  res.json({ 
    success: true, 
    count: userPosts.length,
    data: userPosts 
  });
});

// Get post with comments
app.get('/api/posts/:id', (req, res) => {
  const postId = parseInt(req.params.id);
  console.log(`[REST] GET /api/posts/${postId}`);
  
  const post = posts.find(p => p.id === postId);
  if (!post) {
    return res.status(404).json({ 
      success: false, 
      error: 'Post not found' 
    });
  }
  
  res.json({ 
    success: true, 
    data: post 
  });
});

// Get post's comments
app.get('/api/posts/:id/comments', (req, res) => {
  const postId = parseInt(req.params.id);
  console.log(`[REST] GET /api/posts/${postId}/comments`);
  
  const postComments = comments.filter(c => c.postId === postId);
  res.json({ 
    success: true, 
    count: postComments.length,
    data: postComments 
  });
});

// Scenario: Get user with all posts and comments
// REST requires MULTIPLE requests:
// 1. GET /api/users/1
// 2. GET /api/users/1/posts  
// 3. GET /api/posts/1/comments
// 4. GET /api/posts/2/comments
// = 4+ requests total (N+1 problem)

app.get('/api/users/:id/full', (req, res) => {
  const userId = parseInt(req.params.id);
  console.log(`[REST] GET /api/users/${userId}/full (Complex query)`);
  
  const user = users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  const userPosts = posts.filter(p => p.userId === userId);
  const postsWithComments = userPosts.map(post => ({
    ...post,
    comments: comments.filter(c => c.postId === post.id)
  }));
  
  res.json({
    success: true,
    data: {
      ...user,
      posts: postsWithComments
    }
  });
});

// Root
app.get('/', (req, res) => {
  res.json({
    api: 'REST API',
    port: PORT,
    endpoints: {
      users: 'GET /api/users',
      user: 'GET /api/users/:id',
      createUser: 'POST /api/users',
      userPosts: 'GET /api/users/:id/posts',
      post: 'GET /api/posts/:id',
      postComments: 'GET /api/posts/:id/comments',
      userFull: 'GET /api/users/:id/full'
    }
  });
});

app.listen(PORT, () => {
  console.log(`✅ REST API running on http://localhost:${PORT}`);
  console.log(`   Try: http://localhost:${PORT}/api/users`);
  console.log(`   Try: http://localhost:${PORT}/api/users/1/full`);
});

// Export data for other APIs
module.exports = { users, posts, comments };
