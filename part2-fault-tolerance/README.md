# Part 2: Fault Tolerance với Node.js

## Mô tả
Demo các pattern Fault Tolerance trong microservices architecture:
- **Retry**: Tự động thử lại khi request thất bại
- **Circuit Breaker**: Ngăn chặn cascading failures
- **Rate Limiter**: Giới hạn số lượng request
- **Bulkhead**: Cô lập tài nguyên giữa các services

## Architecture
- **Service A** (Port 3000): Client service, gọi đến Service B với các fault tolerance patterns
- **Service B** (Port 3001): Provider service, có thể simulate failures

## Cài đặt
```bash
npm install
```

## Chạy
```bash
# Chạy cả 2 services
npm start

# Hoặc chạy riêng từng service
npm run start:service-a
npm run start:service-b
```

## Test
```bash
npm test
```

## Giải thích các patterns

### 1. Retry Pattern
- Tự động thử lại khi request thất bại (network timeout, temporary errors)
- Có exponential backoff để tránh overwhelm server
- Use case: Network không ổn định, temporary failures

### 2. Circuit Breaker Pattern  
- Ngăn chặn gọi đến service đang fail liên tục
- 3 states: CLOSED (normal), OPEN (failing), HALF_OPEN (testing)
- Use case: Prevent cascading failures, fail fast

### 3. Rate Limiter Pattern
- Giới hạn số request trong khoảng thời gian
- Bảo vệ service khỏi overload
- Use case: API throttling, DDoS protection

### 4. Bulkhead Pattern
- Cô lập resources (threads, connections) cho từng service
- Một service fail không ảnh hưởng đến services khác
- Use case: Resource isolation, prevent resource exhaustion
