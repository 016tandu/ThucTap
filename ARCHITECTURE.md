# 🏗️ System Architecture & Design Specification

> Tài liệu mô tả kiến trúc hệ thống phục vụ việc giải trình chuyên môn trong báo cáo tốt nghiệp.

---

## 1. 🌐 Tổng quan mô hình kiến trúc

Dự án áp dụng mô hình **Client-Server Authoritative** thời gian thực (Real-time Authoritative Architecture):

```
+-------------------------------------------------------------+
|                      CLIENT TIER                            |
|                                                             |
|   +-----------------------+     +-----------------------+   |
|   |   Astro Landing Page  |     |   Vite Web App        |   |
|   |   - Giới thiệu game   |     |   - Virtual DOM UI    |   |
|   |   - Leaderboard tĩnh  |     |   - Canvas/WebGL Loop |   |
|   |   - SEO / Blog Dev    |     |   - WebSocket Client  |   |
|   +-----------------------+     +-----------------------+   |
+-------------------------------------------------------------+
                              ↕ (WebSocket / HTTP REST)
+-------------------------------------------------------------+
|                      SERVER TIER                            |
|                                                             |
|   +-----------------------------------------------------+   |
|   |   NestJS Application                                |   |
|   |   - Auth / Account Module (JWT)                     |   |
|   |   - Lobby & Room Management Service                 |   |
|   |   - Authoritative Game Loop (20 - 30 Ticks/sec)     |   |
|   |   - WebSocket Gateway (Socket.io / ws)              |   |
|   +-----------------------------------------------------+   |
+-------------------------------------------------------------+
                              ↕
+-------------------------------------------------------------+
|                   PERSISTENCE & CACHE                       |
|                                                             |
|   +-----------------------+     +-----------------------+   |
|   |   PostgreSQL / SQLite |     |   Redis (Optional)    |   |
|   |   - Người dùng / Lịch sử |     |   - Session Cache     |   |
|   |   - Bảng xếp hạng ELO |     |   - Pub/Sub Room Sync |   |
|   +-----------------------+     +-----------------------+   |
+-------------------------------------------------------------+
```

---

## 2. ⚡ Cơ chế đồng bộ mạng (State Synchronization)

1. **Client Input:** Người chơi nhấn phím/thao tác chuột $\rightarrow$ Client chỉ gửi `input vector` (không gửi trực tiếp tọa độ để tránh gian lận).
2. **Server Tick Rate (20Hz - 33Hz):** 
   - Nhận inputs từ tất cả client trong phòng.
   - Tính toán va chạm, vị trí mới, điểm số.
   - Phát sóng (broadcast) gói tin snapshot `game:tick` về toàn bộ người chơi.
3. **Client Interpolation & Virtual DOM Diffing:**
   - Canvas/WebGL render chuyển động nhân vật 60 FPS bằng nội suy (interpolation).
   - **Virtual DOM** cập nhật HUD (thanh máu, điểm số, danh sách người chơi, chat) thông qua diffing engine cực kỳ hiệu quả mà không làm đứng khung hình render.

---

## 3. 🛡️ Cơ chế bảo mật & Chống gian lận (Anti-Cheat)
* **Server-authoritative:** Server là nguồn dữ liệu duy nhất đáng tin cậy (Single Source of Truth).
* **Input Rate Limiting:** Chặn spam packet từ client.
* **State Validation:** Kiểm tra tính hợp lệ của mọi hành động trước khi ghi nhận vào state.
