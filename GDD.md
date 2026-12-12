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

### Luật PvP hiện có trên nhánh week-5

- Trận kéo dài tối đa 180 giây và hòa khi hết giờ. Nếu trước đó chỉ còn một người sống, người đó thắng. Nếu tất cả bị hạ cùng lượt xử lý, trận hòa.
- Sau trận, thành viên có thể đưa cả phòng về trạng thái chờ. Người chơi sẵn sàng lại để bắt đầu trận mới mà giữ nguyên nhóm.
- Bản đồ hiện có kích thước 15 × 13 và đối xứng theo hai trục. Bản 19 × 15 từng được thử riêng và chưa tích hợp vào nhánh này.
- Vòng quanh bom báo phần thời gian còn trước khi nổ. Ô lửa còn hiển thị khoảng 500 ms. Máy chủ tính sát thương tại thời điểm nổ.

Sudden death trong sơ đồ trên là đề xuất thiết kế. Bản hiện tại kết thúc hòa khi hết giờ.

## 4. ⚡ Giao thức mạng & Đồng bộ (Network Protocol)

* **Server Tick Rate:** 20 Ticks/giây (50ms mỗi snapshot).
* **Client Input Payload:** `{ direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE', placeBomb: boolean }`.
* **Server Snapshot Payload:** Vị trí các người chơi, danh sách bom đang đếm ngược, danh sách tia lửa nổ, danh sách items còn trên bản đồ, điểm số và trạng thái sống/chết.

---

## 5. 🛡️ Chế Độ PvE Co-Op (Hợp Tác Sinh Tồn 20 Waves & 5 Bosses)

### 5.1 Cấu trúc 20 Waves
1. **Wave 1 - 4 (Làng Mạc):** Quái cận chiến. Wave 1 có hai quái có thể bị hạ bằng một lần trúng bom, lối thoát quanh góc xuất phát và thưởng 30 xu cho mỗi người còn sống. Wave 2–4 tăng số quái.
2. **Wave 5 (Làng Mạc):** **Boss 1 - Forest King** (Gọi đệ tử & Giậm đất gây choáng 1.5s).
3. **Wave 6 - 9 (Sa Mạc):** Quái bắn xa & Quái biến tốc.
4. **Wave 10 (Sa Mạc):** **Boss 2 - Desert Serpent** (Bão cát cuộn trào & Dash xuyên thùng).
5. **Wave 11 - 14 (Băng Giá):** Quái người đá giáp dày (Tank) & Quái bom tự sát (Kamikaze).
6. **Wave 15 (Băng Giá):** **Boss 3 - Frost Golem** (Đóng băng hoãn nổ bom & Bắn đạn tuyết).
7. **Wave 16 - 17:** Quái tinh anh hỗn hợp (Elite & Kamikaze).
8. **Wave 18:** **Boss 4 - Inferno Titan** (Phun lửa chữ thập 5x5 & Mưa bom tử thần).
9. **Wave 19:** Quái tinh anh hỗn hợp cao cấp.
10. **Wave 20:** **Final Boss - Void Overlord** (Dịch chuyển tức thời & Bom nguyên tử hủy diệt).

Khi đội hoàn thành đợt 20, màn vinh danh **Hộ Vệ Đấu Trường** hiện tên thành viên và cho phép mỗi người tải thẻ chiến thắng PNG. Xem [đặc tả PvE](PVE_SPEC.md) để đối chiếu tạo hình, hiệu ứng và cách nghiệm thu.

### 5.2 Cửa Hàng Nâng Cấp Inter-Wave
Sau mỗi đợt dọn sạch quái, phòng vào `SHOP_PHASE`. Cửa hàng mở đến khi toàn bộ người chơi còn sống bấm **Tiếp tục**:
- **Hồi Máu Cấp Tốc:** Refill 50 HP (30 Coins).
- **Tăng Máu Tối Đa:** +20 Max HP (50 Coins).
- **Giáp Hợp Kim:** +5% Defense (40 Coins).
- **Giày Băng Đồng:** +1 Speed (35 Coins).
- **Kíp Nổ Nhanh:** -10% Thời gian bom nổ (45 Coins).
- **Thuốc Bổ Trợ:** +10% Cooldown Reduction (50 Coins).
