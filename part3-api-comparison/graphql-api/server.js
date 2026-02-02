const express = require('express');
const { ApolloServer, gql } = require('apollo-server-express');

const PORT = 4001;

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
// GraphQL Schema Definition
// ============================================
const typeDefs = gql`
  type User {
    id: ID!
    name: String!
    email: String!
    age: Int!
    posts: [Post!]!
  }
  
  type Post {
    id: ID!
    userId: ID!
    title: String!
    content: String!
    author: User!
    comments: [Comment!]!
  }
  
  type Comment {
    id: ID!
    postId: ID!
    text: String!
    author: String!
    post: Post!
  }
  
  type Query {
    # Get all users
    users: [User!]!
    
    # Get user by ID
    user(id: ID!): User
    
    # Get all posts
    posts: [Post!]!
    
    # Get post by ID
    post(id: ID!): Post
    
    # Search users by name
    searchUsers(name: String!): [User!]!
  }
  
  type Mutation {
    # Create new user
    createUser(name: String!, email: String!, age: Int!): User!
    
    # Create new post
    createPost(userId: ID!, title: String!, content: String!): Post!
    
    # Create new comment
    createComment(postId: ID!, text: String!, author: String!): Comment!
  }
`;

// ============================================
// GraphQL Resolvers
// ============================================
const resolvers = {
  Query: {
    users: () => {
      console.log('[GraphQL] Query: users');
      return users;
    },
    
    user: (_, { id }) => {
      console.log(`[GraphQL] Query: user(${id})`);
      return users.find(u => u.id === parseInt(id));
    },
    
    posts: () => {
      console.log('[GraphQL] Query: posts');
      return posts;
    },
    
    post: (_, { id }) => {
      console.log(`[GraphQL] Query: post(${id})`);
      return posts.find(p => p.id === parseInt(id));
    },
    
    searchUsers: (_, { name }) => {
      console.log(`[GraphQL] Query: searchUsers("${name}")`);
      return users.filter(u => 
        u.name.toLowerCase().includes(name.toLowerCase())
      );
    }
  },
  
  Mutation: {
    createUser: (_, { name, email, age }) => {
      console.log(`[GraphQL] Mutation: createUser(${name})`);
      const newUser = {
        id: users.length + 1,
        name,
        email,
        age
      };
      users.push(newUser);
      return newUser;
    },
    
    createPost: (_, { userId, title, content }) => {
      console.log(`[GraphQL] Mutation: createPost for user ${userId}`);
      const newPost = {
        id: posts.length + 1,
        userId: parseInt(userId),
        title,
        content
      };
      posts.push(newPost);
      return newPost;
    },
    
    createComment: (_, { postId, text, author }) => {
      console.log(`[GraphQL] Mutation: createComment on post ${postId}`);
      const newComment = {
        id: comments.length + 1,
        postId: parseInt(postId),
        text,
        author
      };
      comments.push(newComment);
      return newComment;
    }
  },
  
  // Field resolvers - Resolve nested fields
  User: {
    posts: (user) => {
      console.log(`[GraphQL] Resolve: User.posts for user ${user.id}`);
      return posts.filter(p => p.userId === user.id);
    }
  },
  
  Post: {
    author: (post) => {
      console.log(`[GraphQL] Resolve: Post.author for post ${post.id}`);
      return users.find(u => u.id === post.userId);
    },
    
    comments: (post) => {
      console.log(`[GraphQL] Resolve: Post.comments for post ${post.id}`);
      return comments.filter(c => c.postId === post.id);
    }
  },
  
  Comment: {
    post: (comment) => {
      console.log(`[GraphQL] Resolve: Comment.post for comment ${comment.id}`);
      return posts.find(p => p.id === comment.postId);
    }
  }
};

// ============================================
// Start Server
// ============================================
async function startServer() {
  const app = express();
  
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: true,
    playground: true
  });
  
  await server.start();
  server.applyMiddleware({ app, path: '/graphql' });
  
  app.get('/', (req, res) => {
    res.json({
      api: 'GraphQL API',
      playground: `http://localhost:${PORT}/graphql`,
      examples: {
        'Get user with posts and comments': `
query {
  user(id: 1) {
    id
    name
    email
    posts {
      id
      title
      comments {
        id
        text
        author
      }
    }
  }
}`,
        'Get only what you need': `
query {
  user(id: 1) {
    name
    email
  }
}`,
        'Search users': `
query {
  searchUsers(name: "John") {
    id
    name
    email
  }
}`,
        'Create user': `
mutation {
  createUser(name: "Alice", email: "alice@example.com", age: 28) {
    id
    name
    email
  }
}`
      }
    });
  });
  
  app.listen(PORT, () => {
    console.log(`✅ GraphQL Server running on http://localhost:${PORT}/graphql`);
    console.log(`   Playground: http://localhost:${PORT}/graphql`);
    console.log(`\n   Example query - Get user with posts and comments in SINGLE REQUEST:`);
    console.log(`   query {`);
    console.log(`     user(id: 1) {`);
    console.log(`       name`);
    console.log(`       posts {`);
    console.log(`         title`);
    console.log(`         comments { text }`);
    console.log(`       }`);
    console.log(`     }`);
    console.log(`   }`);
  });
}

startServer().catch(err => {
  console.error('Failed to start GraphQL server:', err);
  process.exit(1);
});
