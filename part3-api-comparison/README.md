# Part 3: So sánh REST vs gRPC vs GraphQL

## Mô tả
Demo và so sánh 3 loại API phổ biến trong microservices:

### 1. REST API (Port 4000)
- **Ưu điểm**: 
  - Dễ hiểu, dễ implement
  - HTTP standard, cache-friendly
  - Tooling phong phú
  - Browser-friendly
  
- **Nhược điểm**:
  - Over-fetching/Under-fetching data
  - Multiple round trips cho related data
  - Không type-safe

- **Use cases tốt nhất**:
  - Public APIs
  - Simple CRUD operations
  - Mobile apps (với caching)
  - Browser-based apps

### 2. gRPC API (Port 5000)
- **Ưu điểm**:
  - Performance cao (Protocol Buffers binary)
  - Strongly typed (proto files)
  - Bi-directional streaming
  - Code generation tự động
  
- **Nhược điểm**:
  - Không browser-friendly
  - Learning curve cao hơn
  - Debug khó hơn (binary protocol)
  - Ít tooling hơn REST

- **Use cases tốt nhất**:
  - Microservices communication (internal)
  - Real-time streaming
  - High-performance systems
  - Polyglot environments

### 3. GraphQL API (Port 4001)
- **Ưu điểm**:
  - Fetch đúng data cần thiết (no over/under-fetching)
  - Single request cho multiple resources
  - Strongly typed schema
  - Great developer experience
  
- **Nhược điểm**:
  - Complex queries có thể expensive
  - Caching khó hơn
  - Learning curve
  - Có thể overkill cho simple APIs

- **Use cases tốt nhất**:
  - Complex data relationships
  - Mobile apps (optimize bandwidth)
  - Rapid frontend development
  - Multiple client types

## Cài đặt
```bash
npm install
```

## Chạy
```bash
# Chạy cả 3 servers
npm start

# Hoặc chạy riêng
npm run start:rest
npm run start:grpc
npm run start:graphql
```

## Test & Benchmark
```bash
npm test
```

## Endpoints

### REST API (http://localhost:4000)
- GET `/api/users` - Lấy danh sách users
- GET `/api/users/:id` - Lấy user theo ID
- POST `/api/users` - Tạo user mới
- GET `/api/users/:id/posts` - Lấy posts của user
- GET `/api/posts/:id/comments` - Lấy comments của post

### gRPC API (localhost:5000)
- `GetUser(id)` - Lấy user
- `GetUserPosts(userId)` - Lấy posts của user  
- `StreamUsers()` - Stream danh sách users
- `CreateUser(user)` - Tạo user

### GraphQL API (http://localhost:4001/graphql)
```graphql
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
      }
    }
  }
}
```

## Performance Comparison

| Metric | REST | gRPC | GraphQL |
|--------|------|------|---------|
| Payload Size | Medium | Small (binary) | Variable |
| Speed | Good | Excellent | Good |
| Multiple Resources | Multiple requests | Single request | Single request |
| Browser Support | ✅ Excellent | ❌ Poor | ✅ Good |
| Type Safety | ❌ No | ✅ Yes | ✅ Yes |
| Streaming | ❌ Limited | ✅ Excellent | 🔶 Limited |
| Learning Curve | Easy | Hard | Medium |
