# HƯỚNG DẪN CHẠY PHẦN 3: REST vs gRPC vs GraphQL

## 📁 Cấu trúc folder
```
part3-api-comparison/
├── package.json
├── README.md
├── COMPARISON.md (document so sánh chi tiết)
├── test-comparison.js (test cả 3 APIs)
│
├── rest-api/
│   └── server.js (REST API - Port 4000)
│
├── grpc-api/
│   ├── proto/
│   │   └── user.proto (Protocol Buffer definition)
│   ├── server.js (gRPC Server - Port 5000)
│   └── client.js (gRPC Client test)
│
└── graphql-api/
    ├── server.js (GraphQL Server - Port 4001)
    └── client.js (GraphQL Client test)
```

---

## 🚀 CÁCH CHẠY

### Bước 1: Cài đặt dependencies
```bash
cd part3-api-comparison
npm install
```

### Bước 2: Chạy servers

#### Option A: Chạy cả 3 servers cùng lúc (RECOMMENDED)
```bash
npm start
```
Sẽ chạy:
- REST API: http://localhost:4000
- gRPC API: localhost:5000
- GraphQL API: http://localhost:4001/graphql

#### Option B: Chạy riêng từng server
```bash
# Terminal 1 - REST API
npm run start:rest

# Terminal 2 - gRPC API  
npm run start:grpc

# Terminal 3 - GraphQL API
npm run start:graphql
```

### Bước 3: Test từng API

#### 🔵 Test REST API
**Browser hoặc Postman:**
```
GET http://localhost:4000/api/users
GET http://localhost:4000/api/users/1
GET http://localhost:4000/api/users/1/posts
GET http://localhost:4000/api/users/1/full
```

**hoặc PowerShell:**
```powershell
# Get all users
Invoke-RestMethod -Uri "http://localhost:4000/api/users" -Method GET

# Get user by ID
Invoke-RestMethod -Uri "http://localhost:4000/api/users/1" -Method GET

# Get user with posts
Invoke-RestMethod -Uri "http://localhost:4000/api/users/1/posts" -Method GET

# Get user full (user + posts + comments) - single endpoint
Invoke-RestMethod -Uri "http://localhost:4000/api/users/1/full" -Method GET
```

**✅ REST API SẼ CHẠY OK** - Dễ nhất, browser-friendly

---

#### 🟢 Test gRPC API

**⚠️ LƯU Ý:** gRPC KHÔNG chạy được từ browser hoặc Postman!

**Cách 1: Chạy test client**
```bash
# Mở terminal mới
cd part3-api-comparison
node grpc-api/client.js
```

**Cách 2: Sử dụng grpcurl (nếu đã cài)**
```bash
# List services
grpcurl -plaintext localhost:5000 list

# Call GetUser
grpcurl -plaintext -d '{"id": 1}' localhost:5000 user.UserService/GetUser
```

**❌ POTENTIAL ISSUES:**
1. **Module not found**: Nếu gặp lỗi không tìm thấy module
   ```bash
   npm install @grpc/grpc-js @grpc/proto-loader
   ```

2. **Proto loading error**: Đảm bảo file `grpc-api/proto/user.proto` tồn tại

3. **Connection refused**: Đảm bảo gRPC server đang chạy (port 5000)

**✅ gRPC SẼ CHẠY OK** nếu:
- Chạy từ Node.js client (KHÔNG phải browser)
- Dependencies đã cài đúng
- Proto file tồn tại

---

#### 🟣 Test GraphQL API

**Cách 1: Sử dụng GraphQL Playground (DỄ NHẤT)**
```
Mở browser: http://localhost:4001/graphql
```

Paste query vào playground:
```graphql
# Query 1: Get user với posts và comments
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
}

# Query 2: Chỉ lấy name và email (no over-fetching)
query {
  user(id: 1) {
    name
    email
  }
}

# Query 3: Create user
mutation {
  createUser(name: "Alice", email: "alice@example.com", age: 28) {
    id
    name
    email
  }
}
```

**Cách 2: Chạy test client**
```bash
node graphql-api/client.js
```

**Cách 3: PowerShell**
```powershell
$query = @"
{
  \"query\": \"{ user(id: 1) { name email posts { title } } }\"
}
"@

Invoke-RestMethod -Uri "http://localhost:4001/graphql" -Method POST -Body $query -ContentType "application/json"
```

**❌ POTENTIAL ISSUES:**
1. **Apollo Server version conflict**
   ```bash
   npm install apollo-server-express@3.13.0 graphql@16.8.1
   ```

2. **Playground not showing**: 
   - Đảm bảo GraphQL server running
   - Try: http://localhost:4001/graphql

**✅ GraphQL SẼ CHẠY OK** - Browser-friendly với playground

---

## 🧪 Test so sánh cả 3 APIs

```bash
# Đảm bảo CẢ 3 servers đang chạy
npm start

# Mở terminal mới, chạy test
npm test
```

Test sẽ chạy các scenarios:
1. ✅ Complex nested data (user + posts + comments)
2. ✅ Selective fields (avoid over-fetching)
3. ✅ Mobile bandwidth optimization
4. ✅ Performance comparison

---

## 📊 KẾT QUẢ DỰ KIẾN

### ✅ CHẠY OK:
| API | Browser | Postman | Node.js Client |
|-----|---------|---------|----------------|
| REST | ✅ | ✅ | ✅ |
| GraphQL | ✅ (Playground) | ✅ | ✅ |
| gRPC | ❌ | ❌ | ✅ |

### ❌ KHÔNG CHẠY:
- **gRPC từ browser**: Không hỗ trợ (HTTP/2 binary protocol)
- **gRPC từ Postman**: Limited support, khó config
- Giải pháp: Dùng Node.js client hoặc grpcurl

---

## 💡 VÍ DỤ CỤ THỂ

### Ví dụ 1: Lấy user với posts và comments

**REST API** (❌ Cần NHIỀU requests):
```bash
# Request 1
GET /api/users/1
# Request 2  
GET /api/users/1/posts
# Request 3
GET /api/posts/1/comments
# Request 4
GET /api/posts/2/comments
# = 4+ requests (N+1 problem)
```

**GraphQL API** (✅ CHỈ 1 request):
```graphql
query {
  user(id: 1) {
    name
    posts {
      title
      comments { text }
    }
  }
}
# = 1 request, lấy đúng data cần thiết!
```

**gRPC API** (✅ CHỈ 1 request):
```javascript
client.GetUserWithPosts({ id: 1 }, callback)
// = 1 request, binary protocol (nhanh hơn)
```

### Ví dụ 2: Mobile app chỉ cần name và email

**REST API** (❌ Over-fetching):
```bash
GET /api/users/1
Response: { id, name, email, age, address, phone, ... }
# Lấy thừa nhiều fields!
```

**GraphQL API** (✅ NO over-fetching):
```graphql
query {
  user(id: 1) {
    name
    email
  }
}
# Chỉ lấy đúng 2 fields cần thiết!
```

---

## 🐛 TROUBLESHOOTING

### Issue 1: Port already in use
```
Error: listen EADDRINUSE: address already in use :::4000
```
**Fix:**
```powershell
# Tìm process sử dụng port
netstat -ano | findstr :4000

# Kill process (thay PID)
taskkill /PID <PID> /F
```

### Issue 2: Module not found
```
Error: Cannot find module 'express'
```
**Fix:**
```bash
npm install
```

### Issue 3: gRPC connection failed
```
Error: 14 UNAVAILABLE: Connection refused
```
**Fix:**
- Đảm bảo gRPC server đang chạy: `npm run start:grpc`
- Check port 5000 available

### Issue 4: GraphQL playground not working
**Fix:**
- Update apollo-server-express version
- Access đúng URL: http://localhost:4001/graphql

---

## 📝 CHECKLIST CHẠY THÀNH CÔNG

- [ ] `npm install` chạy thành công
- [ ] `npm start` chạy cả 3 servers
- [ ] REST: Mở http://localhost:4000/api/users thấy data
- [ ] GraphQL: Mở http://localhost:4001/graphql thấy playground
- [ ] gRPC: Chạy `node grpc-api/client.js` thấy results
- [ ] `npm test` chạy comparison thành công

---

## 🎯 KẾT LUẬN

### ✅ DỄ NHẤT: REST API
- Browser-friendly
- Postman-friendly  
- Nhiều tools support

### ⚡ NHANH NHẤT: gRPC API
- Binary protocol
- Nhưng KHÔNG chạy từ browser
- Chỉ dùng cho microservices internal

### 🎨 LINH HOẠT NHẤT: GraphQL API
- Query chính xác data cần
- Browser-friendly
- Best for frontend development

**Khuyến nghị:** Test REST và GraphQL từ browser, test gRPC từ Node.js client!
