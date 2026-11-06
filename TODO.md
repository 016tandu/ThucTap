# TODO & Kế Hoạch Triển Khai Chi Tiết: BombArena Online (Chế Độ PvE & Đa Bản Đồ)

Tài liệu quy hoạch quy trình làm việc, tối ưu hóa công nghệ, và lộ trình từng bước dành cho trợ lý lập trình AI Antigravity nhằm hiện thực hóa chế độ PvE, Cửa hàng nâng cấp, Đa bản đồ và Chỉ số mở rộng cho dự án BombArena Online.

---

## ⚠️ LƯU Ý QUAN TRỌNG CHO ANTIGRAVITY
*Các task đánh dấu `[ ]` bên dưới bắt buộc phải được hiện thực HOÀN CHỈNH logic xử lý thực tế, KHÔNG ĐƯỢC chỉ tạo code khung (stub code) hoặc bỏ qua.*

---

## 0. Hạng Mục Khắc Phục Lỗi Tồn Động & Tối Ưu Core Gameplay (Critical Fixes)

Hiện tại game gặp 4 lỗi nghiêm trọng làm suy giảm trải nghiệm chơi:

### 🛠️ Task 0.1: Sửa lỗi Di chuyển đè phím (Smooth Input Handler)
- **Vấn đề:** Nhân vật chỉ di chuyển từng ô khi nhấp nhả phím, đè giữ phím không di chuyển liên tục.
- **Giải pháp:**
  1. Cập nhật `InputHandler.ts` ở Client dùng `Set<string>` lưu trạng thái các phím đang đè (`keydown` / `keyup`).
  2. Trong Game Loop Client (60 FPS `requestAnimationFrame`), liên tục kiểm tra phím active để phát tín hiệu di chuyển mượt mà tới Server.
  3. Đảm bảo Server duy trì hướng di chuyển cho đến khi nhận tín hiệu nhả phím.

### 🛠️ Task 0.2: Viết lại Thuật toán AI Bot Thông Minh (Smart Danger-Aware AI)
- **Vấn đề:** AI Bot di chuyển ngẫu nhiên, tự thả bom nhốt mình, tự sát hoặc đứng im.
- **Giải pháp:**
  1. Xây dựng hàm `getDangerMap(gameState)` tính toán toàn bộ các ô thuộc phạm vi vụ nổ chữ thập của các quả bom đang đếm ngược.
  2. **Ưu tiên 1 (Sinh tồn):** Khi Bot đứng ở ô nguy hiểm, kích hoạt ngay BFS tìm đường thoát ra ô an toàn gần nhất (`danger === 0`). Cấm đặt bom khi đang nguy hiểm.
  3. **Ưu tiên 2 (Khử tự sát):** Trước khi quyết định đặt bom, chạy thuật toán kiểm tra: *Nếu đặt bom ở đây, Bot có ít nhất 1 đường thoát ra ô an toàn không?* Nếu không có, HỦY lệnh đặt bom.
  4. **Ưu tiên 3 (Tấn công):** Tìm đường tiếp cận quái/thùng gỗ/người chơi gần nhất khi đã ở vị trí an toàn.

### 🛠️ Task 0.3: Tích hợp Hệ thống Tiền Vàng (Coins) & Đồng bộ Shop Phase
- **Vấn đề:** Qua Wave 1 không nhận được Coins, không mua được đồ trong Cửa hàng.
- **Giải pháp:**
  1. Khi diệt quái Minion: Cộng ngay `+10 Coins` cho player. Khi phá thùng gỗ: Tỉ lệ 50% rớt `+5 Coins`.
  2. Khi Wave kết thúc và chuyển trạng thái `SHOP_PHASE`: Server broadcast event `pve:shop-phase` kèm object `playerStats` (chứa `coins` chuẩn xác) về Client.
  3. Kết nối state `coins` thực tế này vào `ShopModal.tsx` để cập nhật UI và xử lý giao dịch mua đồ.

### 🛠️ Task 0.4: Kết nối Tilemap Graphics Engine & UI vào Game Engine
- **Vấn đề:** Đồ họa vẫn là Neon Grid cũ, Shop UI chưa hiển thị đè lên màn hình chơi.
- **Giải pháp:**
  1. Tích hợp `TilemapManager.ts` vào `GameCanvas.tsx` để render Sprite Sheets 2D theo Biome ('VILLAGE' | 'DESERT' | 'ICE') thay cho Neon Grid.
  2. Tích hợp `ShopModal.tsx` và `BossHPBar.tsx` vào `App.tsx` React Virtual DOM để hiển thị Modal đếm ngược 20s khi `gameState.phase === 'SHOP_PHASE'`.

---

## 1. Môi Trường Công Nghệ Được Phép & Tối Ưu Quy Trình

Dự án duy trì cấu trúc Monorepo TypeScript hiện đại. Mọi thành phần mới thuộc chế độ PvE và Đa bản đồ phải tuân thủ nghiêm ngặt khung công nghệ hiện hữu trong bộ tài liệu dự án (`README.md`, `ARCHITECTURE.md`, `CONVENTIONS.md`):

| Tầng hệ thống | Công nghệ chuẩn mực được phép | Quy tắc hiện thực & Vai trò |
| :--- | :--- | :--- |
| **Client Game Engine** | **Vite**, **TypeScript**, **HTML5 Canvas (60 FPS)** | Render bản đồ dạng Tilemap/Sprite Sheets thay cho Neon Grid; tính toán mượt mà hiệu ứng địa hình (trượt băng, cát lầy, bụi cây). |
| **Client UI & HUD** | **Virtual DOM (React / Preact)** | Dựng giao diện Cửa hàng (Shop Modal), thanh máu Boss, bảng nâng cấp chỉ số. Tận dụng cơ chế Reconciliation để không làm đứng khung hình render Game Loop. |
| **Real-time Backend** | **NestJS**, **Socket.io / WebSockets** | Máy chủ giữ quyền quyết định (Server-Authoritative Game Loop 20Hz - 33Hz). Tính toán va chạm, AI Boss, Wave Manager, xác thực giao dịch Cửa hàng. |
| **Shared Package** | **`@bombarena/shared` (TypeScript ESM)** | Nơi duy nhất khai báo Socket Events, Types/Interfaces (`PlayerStats`, `BossState`, `ShopItem`) dùng chung cho Client và Server. |
| **Audio Engine** | **Web Audio API (AudioContext)** | Tổng hợp âm thanh retro 8-bit theo thời gian thực (Zero Asset Overhead) cho hiệu ứng mua đồ, tuyệt chiêu Boss, nhặt vàng. |
| **Database & Cache** | **PostgreSQL / SQLite**, **Redis** | Lưu trữ thông tin tài khoản, lịch sử đấu PvE, bảng xếp hạng điểm Wave cao nhất. |
| **Tooling & DevOps** | **pnpm Workspaces**, **Docker**, **Prettier**, **ESLint** | Quản lý gói phụ thuộc, container hóa ứng dụng, kiểm soát định dạng code. |

---

## 2. Quy Chuẩn Làm Việc Với Trợ Lý AI Antigravity

### 2.1 Quy Tắc Phân Nhánh & Commit (Git Workflow)
- **Chiến lược nhánh (Trunk-based / Feature Branching):**
  - `fix/input-and-bot-ai`: Khắc phục lỗi di chuyển đè phím & AI Bot né bom.
  - `feat/pve-shared-protocol`: Cập nhật Types và Socket Events tại `@bombarena/shared`.
  - `feat/biome-tilemap-engine`: Nâng cấp Canvas Tilemap Renderer trên Client.
  - `feat/pve-wave-engine`: Xây dựng Wave Manager & AI Boss trên Server NestJS.
  - `feat/pve-shop-ui`: Giao diện Cửa hàng đếm ngược bằng React Virtual DOM.
- **Quy tắc Commit (Conventional Commits):**
  - `fix(client): implement smooth key holding input loop`
  - `fix(server): implement danger map and bfs pathfinding for smart ai bot`
  - `feat(shared): define pve socket events and player stat interfaces`
  - `feat(client): integrate tilemap renderer for desert and ice biomes`
  - `feat(server): build wave manager and boss state machine`

---

## 3. Master TODO Checklist (Danh Sách Tác Vụ Thực Thi)

### 🚨 Giai Đoạn 0: Sửa Lỗi Khẩn Cấp & Core Gameplay (CẦN LÀM NGAY)
- [x] **Task 0.1:** Viết lại `InputHandler.ts` ở Client dùng `Set<string>` bắt sự kiện đè phím di chuyển mượt mà.
- [x] **Task 0.2:** Viết lại `BotEntity` / `AiBotService` sử dụng Danger Zone Map & BFS né bom, hủy lệnh đặt bom tự sát.
- [ ] **Task 0.3:** Tích hợp logic cộng Coins khi diệt quái/thùng gỗ và broadcast `pve:shop-phase` về `ShopModal.tsx`.
- [ ] **Task 0.4:** Cắm `TilemapManager.ts` vào `GameCanvas.tsx` và cắm `ShopModal.tsx` / `BossHPBar.tsx` vào `App.tsx`.

### 📌 Giai Đoạn 1: Shared Protocol & Tilemaps Renderer
- [ ] **Task 1.1:** Cập nhật `@bombarena/shared` bổ sung DTOs, Type Definitions (`PlayerStats`, `BossEntity`) và WS Events cho PvE.
- [ ] **Task 1.2:** Tải / Tích hợp bộ Sprite Sheets 2D Top-Down cho 3 môi trường Làng mạc, Sa mạc, Băng giá vào `apps/client/public/assets/`.
- [ ] **Task 1.3:** Hoàn thiện `TilemapManager.ts` trên Client Canvas 60 FPS, thay thế Neon Grid cũ.
- [ ] **Task 1.4:** Tích hợp logic xử lý địa hình (Cát lầy giảm tốc, Mặt băng trượt, Bụi cây ẩn nấp) trên cả Server và Client.

### 📌 Giai Đoạn 2: Hệ Thống Chỉ Số & Cửa Hàng Inter-Wave
- [ ] **Task 2.1:** Bổ sung các chỉ số `currentHp`, `maxHp`, `defense`, `coins`, `cdr` vào `PlayerEntity` trên NestJS Server.
- [ ] **Task 2.2:** Xây dựng WebSocket Handler `pve:buy-item` trên Server để kiểm tra số dư xu và cập nhật chỉ số nhân vật.
- [ ] **Task 2.3:** Xây dựng Component `ShopModal.tsx` bằng React Virtual DOM hiển thị đếm ngược 20s và danh mục nâng cấp.
- [ ] **Task 2.4:** Thêm hiệu ứng âm thanh 8-bit Web Audio API khi mua đồ thành công hoặc mua thất bại.

### 📌 Giai Đoạn 3: Wave Engine & AI Quái Thường (Minions)
- [ ] **Task 3.1:** Hoàn thiện `PvEWaveService` quản lý 20 Waves và đợt chuyển giao giữa các Wave.
- [ ] **Task 3.2:** Lập trình AI cho Quái thường (Cận chiến, Bắn xa, Quái tự sát).
- [ ] **Task 3.3:** Viết cơ chế rớt Xu / Item khi tiêu diệt quái hoặc phá hủy thùng gỗ.

### 📌 Giai Đoạn 4: 5 Boss Phân Cấp & Kỹ Năng Độc Đáo
- [ ] **Task 4.1:** Hiện thực Boss 1 - Forest King (Gọi đệ & Giậm đất choáng).
- [ ] **Task 4.2:** Hiện thực Boss 2 - Desert Serpent (Bão cát giảm tầm nhìn & Dash).
- [ ] **Task 4.3:** Hiện thực Boss 3 - Frost Golem (Bắn đạn băng & Đóng băng bom).
- [ ] **Task 4.4:** Hiện thực Boss 4 - Inferno Titan (Phun lửa hình chữ thập 5x5).
- [ ] **Task 4.5:** Hiện thực Boss 5 - Void Overlord (Dịch chuyển tức thời & Bom nguyên tử).

### 📌 Giai Đoạn 5: HUD PvE, Reconnect & Đóng Gói
- [ ] **Task 5.1:** Thiết kế thanh Máu Boss (Boss HP Bar) hiển thị đầu màn hình và chỉ số người chơi trên HUD.
- [ ] **Task 5.2:** Kiểm thử tính độc lập giữa 2 chế độ PvP Battle Royale và PvE Co-Op.
- [ ] **Task 5.3:** Cập nhật tài liệu dự án `GDD.md`, `ARCHITECTURE.md`, `PROGRESS.md`.
- [ ] **Task 5.4:** Chạy kiểm thử hiệu năng và hoàn thiện bản đóng gói Docker Compose.

---
*Tài liệu được khởi tạo và ghi nhận chính thức vào hệ thống quản lý dự án BombArena Online.*
