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
   - Canvas vẽ qua `requestAnimationFrame` và nội suy bước ngắn của người chơi từ xa giữa hai snapshot liên tiếp. Bỏ nội suy khi đổi wave, nhảy xa hoặc bật giảm chuyển động. Chưa đo FPS thực tế.
   - **Virtual DOM** cập nhật HUD (thanh máu, điểm số, danh sách người chơi, chat) thông qua diffing engine cực kỳ hiệu quả mà không làm đứng khung hình render.

---

### Vòng đời PvP trên nhánh week-5

- Máy chủ tạo mốc kết thúc sau 180 giây. Khi hết giờ, snapshot cuối báo kết quả hòa.
- Sau khi trận kết thúc, thành viên có thể gửi `game:return-to-room`. Máy chủ đưa phòng về trạng thái chờ và cập nhật cho cả phòng. Người chơi bấm sẵn sàng lại, bot giữ trạng thái sẵn sàng. Lượt mới tạo lại trạng thái người chơi và bàn đấu.
- Bản đồ PvP phản chiếu địa hình theo hai trục. PvE tiếp tục sinh theo biome.
- Canvas nhận ô nổ từ snapshot và giữ hiệu ứng 500 ms ở phía client. Sát thương vẫn được máy chủ áp dụng tại thời điểm nổ. Vòng quanh bom dùng thời gian còn lại để hiển thị cảnh báo.
- Phòng hiện lưu trong bộ nhớ của tiến trình NestJS. Redis và PostgreSQL xuất hiện trong cấu hình Compose, chưa có luồng lưu phiên trận qua hai dịch vụ này.

### Khôi phục đường truyền ngắn

Socket.IO giữ thông tin phiên trong bộ nhớ tối đa khoảng 12 giây. Khi transport lỗi, server dừng hướng di chuyển và giữ thành viên. Khi client nối lại đúng phiên, server hủy lịch loại người chơi và gửi thông tin phòng cùng snapshot hiện tại. Khi hết hạn, server loại thành viên theo luật rời phòng. Snapshot đầu và cuối trận được gửi tin cậy, các tick giữa trận dùng gói volatile để hạn chế phát lại dữ liệu cũ. Tải lại trang hoặc khởi động lại server tạo phiên mới.

## 3. 🛡️ Cơ chế bảo mật & Chống gian lận (Anti-Cheat)
* **Server-authoritative:** Server là nguồn dữ liệu duy nhất đáng tin cậy (Single Source of Truth).
* **Input Rate Limiting:** Chặn spam packet từ client.
* **State Validation:** Kiểm tra tính hợp lệ của mọi hành động trước khi ghi nhận vào state.

---

## 4. ⚔️ Kiến trúc Chế độ PvE Co-Op & Đa Bản Đồ (PvE Engine Architecture)

### 4.1 Vòng Lặp Trạng Thái Vòng Đấu (PvE Wave Lifecycle)
```
[WAVE_ACTIVE: Spawn Quái & Boss] 
              ⬇ (Quét sạch quái)
[WAVE_COMPLETED: Kích hoạt đợt chuyển giao]
              ⬇
[SHOP_PHASE: Đếm ngược 20s - Mua sắm nâng cấp]
              ⬇ (Hết 20s)
[WAVE_PREPARE: Chuẩn bị sàn đấu mới & Chuyển Biome]
              ⬇
[WAVE_ACTIVE: Bắt đầu Wave n + 1]
```

### 4.2 Hệ Thống Đa Bản Đồ & Hiệu Ứng Địa Hình (Multi-Biome Engine)
- **Làng Mạc (Village Biome):** Địa hình Bụi Cây (Bush Tile) cho phép ẩn nấp, giảm độ mờ hiển thị và ẩn khỏi tầm ngắm của quái thường.
- **Sa Mạc (Desert Biome):** Cát Lầy (Quicksand Tile) tạo lực cản làm giảm 20% tốc độ di chuyển; Bão Cát (Sandstorm) làm giảm tầm nhìn HUD.
- **Băng Giá (Ice Biome):** Mặt Băng (Ice Slide Tile) tạo lực quán tính trượt thêm 1-2 ô khi người chơi thả phím.

### 4.3 Máy Trạng Thái Boss (Boss State Machine)
- `IDLE` $\rightarrow$ `CHASE` $\rightarrow$ `SKILL` $\rightarrow$ `STUNNED`.
- Quản lý Cooldown độc lập từng kỹ năng.
- Hỗ trợ Rage Mode khi máu dưới 35%: Tăng 30% tốc độ di chuyển và giảm 30% thời gian hồi chiêu.
