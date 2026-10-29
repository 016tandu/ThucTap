# 🎮 Game Design Document (GDD) - BombArena Online

> Tài liệu đặc tả chi tiết cơ chế trò chơi BombArena Online - Đồ án thực tập.

---

## 1. 🎯 Tổng quan trò chơi
* **Tên dự án:** BombArena Online
* **Thể loại:** 2D Top-Down Action / Multiplayer Battle Royale (2 - 4 người chơi/phòng)
* **Góc nhìn:** Top-down Grid-based (Lưới ô vuông 15x13)
* **Mục tiêu:** Di chuyển, đặt bom phá chướng ngại vật, nhặt vật phẩm gia tăng sức mạnh, tiêu diệt toàn bộ đối thủ để trở thành người sống sót cuối cùng.

---

## 2. 🕹️ Cơ chế điều khiển & Gameplay Core

### 2.1 Điều khiển (Input)
* **Di chuyển:** `W, A, S, D` hoặc phím mũi tên (`↑, ↓, ←, →`).
* **Đặt bom:** Phím `Space` (Cách).
* **Kích hoạt vật phẩm đặc biệt (nếu có):** Phím `E` hoặc `F`.

### 2.2 Các loại ô trên bản đồ (Tile Types)
1. **Empty Tile (0):** Đường đi trống, nhân vật và bom có thể đặt vào.
2. **Hard Wall (1):** Tường cứng cố định không thể phá hủy và không thể đi qua.
3. **Soft Box (2):** Thùng gỗ chướng ngại vật có thể bị phá hủy bởi bom; có tỉ lệ rơi ra Item.

### 2.3 Hệ thống vật phẩm (Power-ups)
* 💥 **Bomb Count (+1):** Tăng số lượng bom có thể đặt cùng một lúc (mặc định: 1, tối đa: 5).
* 🔥 **Fire Range (+1):** Tăng tầm sát thương của tia lửa nổ theo hình chữ thập (mặc định: 1 ô, tối đa: 6 ô).
* 👟 **Speed Boost:** Tăng tốc độ di chuyển của nhân vật thêm 15%.
* 🛡️ **Shield:** Tạo lá chắn đỡ 1 lần sát thương vụ nổ trong 10 giây.

---

## 3. 🌐 Vòng đời trận đấu & Logic Phòng (Room Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> LOBBY: Tham gia sảnh chờ
    LOBBY --> ROOM_WAITING: Tạo phòng hoặc Nhập mã PIN vào phòng
    ROOM_WAITING --> IN_GAME: Chủ phòng bấm "Bắt đầu" (Tất cả Ready)
    IN_GAME --> SUDDEN_DEATH: Hết 2 phút (Vòng bo thu hẹp từ rìa)
    IN_GAME --> GAME_OVER: Chỉ còn 1 người sống sót
    SUDDEN_DEATH --> GAME_OVER: Xác định người chiến thắng
    GAME_OVER --> ROOM_WAITING: Trở về phòng chờ sau 5 giây
```

---

## 4. ⚡ Giao thức mạng & Đồng bộ (Network Protocol)

* **Server Tick Rate:** 20 Ticks/giây (50ms mỗi snapshot).
* **Client Input Payload:** `{ direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE', placeBomb: boolean }`.
* **Server Snapshot Payload:** Vị trí các người chơi, danh sách bom đang đếm ngược, danh sách tia lửa nổ, danh sách items còn trên bản đồ, điểm số và trạng thái sống/chết.
