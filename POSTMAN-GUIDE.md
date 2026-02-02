# 📮 HƯỚNG DẪN IMPORT & TEST POSTMAN

## 📦 Files Postman Collection

### Part 2: Fault Tolerance
```
part2-fault-tolerance/Fault-Tolerance-Demo.postman_collection.json
```

### Part 3: API Comparison
```
part3-api-comparison/API-Comparison.postman_collection.json
```

---

## 🚀 CÁCH IMPORT VÀO POSTMAN

### Bước 1: Mở Postman

### Bước 2: Import Collection
1. Click **"Import"** (góc trên bên trái)
2. Chọn tab **"File"**
3. Kéo thả hoặc browse đến file `.postman_collection.json`
4. Click **"Import"**

### Bước 3: Xem Collections
- Collections sẽ xuất hiện ở sidebar bên trái
- Mỗi collection có nhiều folders và requests

---

## ✅ PART 2: FAULT TOLERANCE - TEST GUIDE

### Trước khi test:
```bash
cd part2-fault-tolerance
npm install
npm start
```

Đảm bảo:
- ✅ Service A: http://localhost:3000
- ✅ Service B: http://localhost:3001

### 📝 Test Cases

#### 1️⃣ Health Checks (Test trước nhất!)
```
✅ Service A - Health Check
✅ Service B - Health Check
✅ Service A - Root (All Endpoints)
```
**Expected:** Status 200, response có `status: "healthy"`

---

#### 2️⃣ Retry Pattern
**Test:** `Test Retry Pattern - Single Call`

**Cách test:**
1. Chạy 1 lần
2. Xem Console/Response
3. Có thể success hoặc fail (30% fail rate)
4. Chạy nhiều lần → thấy retry mechanism

**Expected Results:**
- ✅ Success: `{ pattern: "Retry", success: true, data: {...} }`
- ❌ Failed: `{ pattern: "Retry", success: false, message: "Failed after all retries" }`

**So sánh:**
- Test `Service B - Direct Call` → Không có retry, fail ngay
- Test `Retry Pattern` → Tự động retry 3 lần

---

#### 3️⃣ Circuit Breaker Pattern
**Test:** `Test Circuit Breaker - Single Call`

**Cách test:**
1. Chạy 1 lần → có thể success/fail
2. Chạy liên tục 10 lần nhanh → Circuit sẽ OPEN
3. Check `Get Circuit Status` → Thấy state = OPEN
4. Thử gọi lại → Fail fast với message "Circuit is OPEN"
5. Đợi 10 giây → Circuit chuyển HALF_OPEN
6. Chạy lại → Thử lại service

**Expected States:**
- `CLOSED` → Bình thường, requests đi qua
- `OPEN` → Service failing, block tất cả requests
- `HALF_OPEN` → Testing nếu service đã recover

**💡 Thử nghiệm:**
```
Run 1-3: Một số fail → Circuit vẫn CLOSED
Run 4-7: Nhiều failures → Circuit OPEN
Run 8-10: All fail fast → "Circuit is OPEN - Service is unavailable"
Wait 10s: Circuit → HALF_OPEN
Run 11: Test nếu service recovered
```

---

#### 4️⃣ Rate Limiter Pattern
**Test:** `Test Rate Limiter - User 1/2/3`

**Cách test:**
1. Chọn 1 user (User 1)
2. Click **Send** nhiều lần liên tục (10-15 lần)
3. Xem response time tăng dần
4. Một số requests sẽ bị queued

**Limits:**
- Max 2 concurrent requests
- Min 1 second giữa requests
- Max 10 requests/minute

**Expected:**
- Request 1-2: Fast (concurrent)
- Request 3-10: Queued, delayed
- Request 11+: May fail với "Rate limit exceeded"

**💡 Tips:**
- Dùng **Runner** → Chạy 15 iterations liên tục
- Xem **Timeline** graph → Thấy requests bị throttle

---

#### 5️⃣ Bulkhead Pattern
**Test:** 3 pools khác nhau

**Cách test:**
1. Chạy `Heavy Pool` → Sẽ chậm (vài giây)
2. NGAY LẬP TỨC chạy `Critical Pool` → Vẫn nhanh!
3. → Chứng minh: Heavy pool KHÔNG block Critical pool

**Pools:**
- **Critical Pool**: 5 concurrent, min 100ms → Ưu tiên cao, nhanh
- **Normal Pool**: 2 concurrent, min 200ms → Trung bình
- **Heavy Pool**: 1 concurrent, min 500ms → Chậm, cô lập

**Expected:**
```
Heavy request: 3-5 seconds
Critical request: <500ms (vẫn fast dù heavy đang chạy!)
```

---

#### 6️⃣ Combined Pattern
**Test:** `Test Combined (All Patterns)`

**What happens:**
1. Rate Limiter → Queue request nếu quá nhiều
2. Circuit Breaker → Fail fast nếu service down
3. Retry → Tự động retry nếu fail

**Cách test:**
- Chạy 5-10 lần liên tục
- Xem tất cả patterns hoạt động cùng nhau
- Production-ready approach!

---

## ✅ PART 3: API COMPARISON - TEST GUIDE

### Trước khi test:
```bash
cd part3-api-comparison
npm install
npm start
```

Đảm bảo:
- ✅ REST API: http://localhost:4000
- ✅ GraphQL API: http://localhost:4001/graphql
- ⚠️ gRPC API: Không test được trên Postman (chỉ Node.js client)

### 📝 Test Cases

#### 1️⃣ Health Checks
```
✅ REST API - Root
✅ GraphQL API - Root
```

---

#### 2️⃣ REST API Tests

**Scenario: Lấy User + Posts + Comments**

Chạy theo thứ tự:
1. `Get User by ID` → User data
2. `Get User's Posts` → Posts của user
3. `Get Post's Comments` → Comments của từng post

**Problem:**
- ❌ Cần 3-4+ requests
- ❌ N+1 problem
- ❌ Over-fetching (lấy tất cả fields dù chỉ cần 1 vài fields)

**Alternative:**
- `Get User Full` → Custom endpoint, 1 request
- Nhưng vẫn over-fetching, và phải tạo nhiều endpoints cho các use cases khác

---

#### 3️⃣ GraphQL API Tests

**Scenario 1: Basic Query**
```
Query: Get All Users
Query: Get User by ID
```
→ Tương tự REST, nhưng POST request với query string

---

**Scenario 2: NO Over-fetching** ⭐
```
Query: User - ONLY Name & Email
```

**Kết quả:**
```json
{
  "data": {
    "user": {
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
```

**So sánh REST:**
- REST: `GET /api/users/1` → Trả về `{ id, name, email, age }` (tất cả!)
- GraphQL: Chỉ trả về fields yêu cầu → Nhỏ hơn, optimize bandwidth

---

**Scenario 3: Nested Data - Single Request** ⭐⭐⭐
```
Query: User + Posts + Comments (Single Request!)
```

**Kết quả:** TẤT CẢ data trong 1 request!
```json
{
  "data": {
    "user": {
      "name": "John Doe",
      "posts": [
        {
          "title": "First Post",
          "comments": [
            { "text": "Great post!", "author": "Alice" }
          ]
        }
      ]
    }
  }
}
```

**So sánh REST:**
- REST: 4+ requests (GET user → GET posts → GET comments cho mỗi post)
- GraphQL: 1 request duy nhất! 🔥

---

**Scenario 4: Mobile Optimization** ⭐
```
Query: Mobile Optimized (Only Needed Fields)
```

**Use case:** Mobile app chỉ cần hiển thị:
- User name (không cần email, age, id)
- Post titles (không cần content)

**Payload:**
- REST: ~500 bytes (tất cả fields)
- GraphQL: ~200 bytes (chỉ fields cần thiết) → 60% reduction!

---

**Scenario 5: Complex Query** ⭐⭐⭐
```
Query: All Users with Posts & Comments
```

**REST equivalent:** 10-20+ requests
**GraphQL:** 1 request duy nhất!

---

#### 4️⃣ Comparison Scenarios Folder

**Mục đích:** So sánh trực tiếp REST vs GraphQL

**Test:**
1. Chạy folder `[REST] Scenario: Get User + Posts + Comments`
   - Chạy từng request (Step 1, 2, 3, 4)
   - Đếm: 4 requests

2. Chạy folder `[GraphQL] Scenario: Get User + Posts + Comments`
   - Chỉ 1 request!
   - Same data, nhưng faster và efficient hơn

**Kết luận:**
- REST: 4+ requests, over-fetching, N+1 problem
- GraphQL: 1 request, exact data, optimized ✅

---

## 📊 SO SÁNH KẾT QUẢ

### REST API
✅ **Chạy OK trên Postman**
✅ Dễ test, dễ hiểu
✅ Browser-friendly

❌ Multiple requests cho nested data
❌ Over-fetching
❌ N+1 problem
❌ Phải tạo nhiều custom endpoints

### GraphQL API
✅ **Chạy OK trên Postman**
✅ Single request cho complex data
✅ No over-fetching
✅ No N+1 problem
✅ Flexible queries

🔶 POST request (hơi phức tạp hơn REST GET)
🔶 Learning curve cao hơn

### gRPC API
❌ **KHÔNG chạy được trên Postman**

**Lý do:**
- Binary protocol (Protocol Buffers)
- HTTP/2 required
- Không có REST/HTTP interface

**Cách test:**
```bash
node grpc-api/client.js
# hoặc dùng grpcurl
```

---

## 💡 TIPS & TRICKS

### 1. Sử dụng Postman Runner
- Select collection → Click **"Run"**
- Chạy tất cả requests tự động
- Xem overall results

### 2. Sử dụng Environments
- Tạo environment với variables:
  - `serviceA`: http://localhost:3000
  - `serviceB`: http://localhost:3001
  - `restAPI`: http://localhost:4000
  - `graphqlAPI`: http://localhost:4001

### 3. Save Responses
- Click **"Save Response"** để so sánh results
- Useful cho comparing REST vs GraphQL payloads

### 4. Tests Tab
Thêm test script để auto-verify:
```javascript
// Test status code
pm.test("Status is 200", function () {
    pm.response.to.have.status(200);
});

// Test response time
pm.test("Response time < 500ms", function () {
    pm.expect(pm.response.responseTime).to.be.below(500);
});
```

### 5. Pre-request Scripts
Auto-generate random data:
```javascript
// Generate random user ID
pm.environment.set("userId", Math.floor(Math.random() * 3) + 1);
```

---

## 🎯 TESTING CHECKLIST

### Part 2: Fault Tolerance
- [ ] Health checks pass
- [ ] Retry pattern works (retry on failure)
- [ ] Circuit breaker opens after multiple failures
- [ ] Rate limiter throttles excessive requests
- [ ] Bulkhead isolates heavy tasks
- [ ] Combined pattern works together

### Part 3: API Comparison
- [ ] REST: Get user works
- [ ] REST: Multiple requests needed for nested data
- [ ] GraphQL: Single query gets nested data
- [ ] GraphQL: No over-fetching (selective fields)
- [ ] GraphQL: Payload smaller than REST
- [ ] Compare: REST (4 requests) vs GraphQL (1 request)

---

## 🐛 TROUBLESHOOTING

### Error: ECONNREFUSED
**Problem:** Server không chạy

**Fix:**
```bash
# Part 2
cd part2-fault-tolerance
npm start

# Part 3
cd part3-api-comparison
npm start
```

### Error: 404 Not Found
**Problem:** Sai endpoint URL

**Fix:** Check collection variables hoặc hardcoded URLs

### GraphQL: Query error
**Problem:** Sai syntax trong query string

**Fix:** 
- Check dấu `"` escape: `\"`
- Test trên GraphQL Playground trước: http://localhost:4001/graphql
- Copy query sang Postman

---

## 🎉 DONE!

Giờ có thể:
1. Import 2 collections vào Postman
2. Test tất cả endpoints
3. So sánh REST vs GraphQL
4. Demo Fault Tolerance patterns
5. Chứng minh các concepts trong bài thuyết trình!

**Questions?** Check:
- `part2-fault-tolerance/README.md`
- `part3-api-comparison/README.md`
- `part3-api-comparison/RUNNING-GUIDE.md`
- `part3-api-comparison/COMPARISON.md`
