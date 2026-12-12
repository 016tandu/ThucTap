# 📊 Project Progress & Internship Milestones (Nhật Ký Tiến Độ)

> Nhật ký tiến độ phục vụ đánh giá thực tập tốt nghiệp theo từng tuần.

## Bản cập nhật PvE phối hợp

- Hoàn thiện năm tạo hình Canvas, hiệu ứng tung chiêu và hạ boss, cùng màn vinh danh và thẻ PNG của đội.
- Sửa ô xuất hiện của boss và quái triệu hồi, sát thương lửa chữ thập và mưa bom của Khổng Lồ Hỏa Diệm.
- Build thành công. Bộ kiểm thử đạt 203 kiểm tra, gồm kiểm thử tuần tự 20 đợt với đồng hồ cửa hàng tăng tốc và kiểm tra thắng PvE khi còn đồng đội đã bị hạ.
- Hai phiên Chrome trên cùng máy đã kiểm tra PvP, vào PvE ở đợt 1, tung chiêu và hạ từng boss tại năm mốc kiểm thử, rồi cùng tải thẻ chiến thắng PNG.
- Xem [đặc tả PvE](PVE_SPEC.md) để đối chiếu từng boss và phạm vi nghiệm thu.

### Nhịp hình trong demo hai góc nhìn

- Canvas giữ một lớp địa hình tĩnh và dựng lại khi bàn hoặc biome thay đổi. Bụi cây và cát lầy vẫn vẽ riêng để giữ chuyển động.
- Bước di chuyển một ô được nội suy qua các khung hình. Đổi đợt, dịch chuyển xa và chế độ giảm chuyển động dùng vị trí máy chủ ngay. Rung khi bom nổ giảm dần bằng dao động nhất quán.
- Phím di chuyển gửi sự kiện ngay khi nhấn hoặc nhả làm đổi hướng, để một lần nhấn ngắn vẫn được xử lý giữa hai khung hình.
- Mẫu đo cục bộ ghi hai góc nhìn đồng thời giảm số khoảng cách khung vượt 25 ms từ 201 xuống 28 trên 300 mẫu. Đây là phép đo của lần quay trên cùng một máy.

---

## Mốc đã xác nhận trên nhánh week-5

| Mốc | Phần triển khai | Bằng chứng |
| --- | --- | --- |
| Tuần 3 | Sảnh, phòng, kết nối, chat, âm thanh, bot luyện tập, snapshot đầu trận và cấu hình build | Mã trên nhánh week-3 |
| Tuần 4 | Xử lý phím, độ khó và AI bot, chỉ số PvE, wave và boss, cửa hàng, biome | Build thành công, 91 kiểm tra đạt |
| Tuần 5 | Đồng hồ và hòa khi hết giờ, chơi lại cùng phòng, bản đồ PvP đối xứng, vòng vẽ Canvas, nội suy từ xa, vòng báo bom và hiệu ứng nổ 500 ms | Build shared, client và server thành công. 103 kiểm tra đạt, 0 lỗi. Hai client cục bộ chơi hết trận và bắt đầu trận thứ hai |

Ưu tiên tiếp theo là triển khai thử qua HTTPS và chạy PvP trên hai mạng. Chưa có kết quả nghiệm thu qua Internet, nối lại phiên hoặc đo mức cải thiện độ mượt. Xem tiêu chí chốt bản demo trong [TODO.md](TODO.md).

## Chuẩn bị bản demo qua Internet

Đã thêm proxy Socket.IO cùng địa chỉ trong Vite và Nginx. Build client và kiểm tra cấu hình Compose đạt. Hai client cục bộ qua Vite preview đã dùng WebSocket và polling, nhận cùng kết quả, chơi lại và cập nhật phòng khi một người ngắt kết nối. Đã build hai image Docker và chạy qua Nginx tại http://localhost:4387. Kiểm thử PvP qua Nginx đạt với WebSocket và polling, gồm chơi lại, ngắt kết nối và dọn phòng trống. PvE đã khởi tạo đợt 1 có quái. Còn kiểm tra HTTPS qua Internet và chơi PvE đến cửa hàng.

Đã kiểm tra hồi quy chuyển đợt PvE ở tầng dịch vụ. Ca thử đi từ đợt 1 qua cửa hàng tới đợt 2, xác nhận giữ xu và giáp, dọn bom cũ và đưa người chơi về ô trống. Bộ kiểm thử đạt 113 kiểm tra, 0 lỗi. Chưa chơi trọn PvE trên trình duyệt.

Bản HTTPS tạm đã qua kiểm thử PvP hai client với WebSocket và polling, gồm vào phòng, kết quả, chơi lại và ngắt kết nối. Hai client kiểm thử chạy từ cùng máy. Lượt chơi từ hai mạng độc lập vẫn cần xác nhận.

## Kiểm thử qua trình duyệt sau khi đóng gói

Đã sửa thanh đầu trang bị lệch kiểu CSS, bàn đấu bị cắt ở 1280 × 800 và bố cục phòng trên màn hẹp. Máy chủ giữ mỗi kết nối ở một phòng, chỉ bắt đầu khi mọi người sẵn sàng và lấy tên gửi chat từ danh sách thành viên. Quái PvE dùng đường đi ngắn nhất qua các ô đi được để vòng qua vật cản. Nginx cập nhật địa chỉ máy chủ trò chơi theo DNS của Docker.

Hai tab Edge qua URL HTTPS đã chạy hết PvP, chơi lại, rời phòng và thử di chuyển, đặt bom trong PvE. Không ghi nhận lỗi JavaScript chưa xử lý trong lượt đó. Canvas vừa theo chiều cao ở 1280 × 800 và theo chiều ngang ở 640 px. Hai image Docker build thành công, cấu hình Nginx hợp lệ và bộ kiểm thử đạt 118 kiểm tra, 0 lỗi. Chưa có lượt chơi từ hai mạng độc lập hoặc lượt PvE chơi trọn bằng trình duyệt.

## Tuần 6. Nối lại và cửa hàng PvE

- Khôi phục ngắt kết nối ngắn trong cửa sổ 12 giây. Server giữ chỗ, dừng di chuyển và gửi trạng thái mới khi phiên quay lại. Khi hết hạn, server loại người chơi và xử lý kết quả PvP.
- Cửa hàng hiển thị phản hồi của server, vô hiệu hóa mua khi mất kết nối hoặc người chơi bị hạ. PvE chặn đặt bom mới trong pha cửa hàng và chuẩn bị đợt. Phím Space trên nút có focus kích hoạt nút.
- Build client và server đạt. Bộ kiểm thử tự động đạt 120 kiểm tra, 0 lỗi. Mã kiểm thử nối lại nằm tại `apps/client/scripts/verify-recovery.mjs`.

Docker build và kiểm tra Nginx đạt. Script qua link HTTPS công khai xác nhận bốn kết quả: giữ chỗ và dừng di chuyển, nối lại đúng người chơi, xử lý hết hạn và tạo phiên mới khi đã hết hạn. Hai client kiểm thử chạy từ cùng máy.

### Kiểm thử PvE qua HTTPS

Đợt 1 có hai quái chịu được một lần trúng bom, lối thoát quanh góc xuất phát và phần thưởng 30 xu cho người còn sống. Client Socket.IO qua bản Docker HTTPS đã đặt bom, thoát vùng nổ, dọn đợt 1, mua hồi máu với đúng 30 xu và giữ số dư khi sang đợt 2. Full build thành công và 123 kiểm tra tự động đạt. Lượt này kiểm tra qua giao thức. Giao diện cửa hàng vẫn cần nghiệm thu trên trình duyệt.

Đã khôi phục bản demo sau khi Docker dừng. Profile preview trong Compose khởi tạo tunnel HTTPS và cấp URL mới. Chạy lại bốn ca nối lại trên URL mới đều đạt.

### Nghiệm thu giao diện qua Chromium

Build toàn bộ workspace thành công. Bộ kiểm thử đạt 123 kiểm tra và script nối lại qua HTTPS đạt cả bốn ca. Chromium trong Docker chạy qua URL HTTPS đã xác nhận hai client cùng kết quả PvP và chơi lại được. Bàn đấu vừa ở 1280 × 800. Cũng đã chơi PvE bằng input bàn phím, nhận thưởng, mua hồi máu bằng Space và sang đợt 2 với số dư đúng.

Trong lượt đầu, nút bắt đầu co giãn liên tục và thao tác Space rất ngắn có thể bị bỏ qua giữa hai khung hình. Đã bỏ hiệu ứng đổi kích thước nút và giữ lệnh đặt bom đến khi vòng đọc phím xử lý. Lượt chạy lại qua cả hai chế độ không ghi nhận ngoại lệ JavaScript. Hai client trình duyệt dùng cùng một máy, chưa nghiệm thu từ hai mạng độc lập.

## 📅 Tổng quan lộ trình (Internship Roadmap)

```
[Tuần 1-2: Khởi tạo & Nghiên cứu] 
        ⬇
[Tuần 3-4: Kiến trúc WebSocket & Core Game Engine] 
        ⬇
[Tuần 5-6: Virtual DOM UI, Lobby & Matchmaking] 
        ⬇
[Tuần 7-8: Đồng bộ mạng, Chống Lag, Test & Hoàn thiện] 
        ⬇
[Tuần 9-10: Triển khai Docker, Viết Báo Cáo & Phản biện]
```

---

## 📋 Chi tiết tiến độ từng tuần

### 🟢 Giai đoạn 1: Khởi tạo dự án & Thiết kế hệ thống (Tuần 1 - 2)
- [x] Thiết lập kho mã nguồn Git & nhánh `main`.
- [x] Chuẩn hóa bộ tài liệu quy chuẩn (`CONVENTIONS.md`, `PROGRESS.md`, `FILEMAP.md`, `ARCHITECTURE.md`).
- [x] Lựa chọn chính thức đề tài Web Game & hoàn thiện Game Design Document (`GDD.md`).
- [x] Khởi tạo Monorepo (`apps/client`, `apps/server`, `apps/landing`, `packages/shared`).
- [x] Xây dựng package `@bombarena/shared` (WS Events, Types, Game Constants).
- [x] Xây dựng WebSocket Gateway & Game Loop trên NestJS (`apps/server`).
- [x] Xây dựng Virtual DOM UI & Game Canvas trên Vite React (`apps/client`).
- [x] Xây dựng Landing Page trên Astro (`apps/landing`).

### 🟡 Giai đoạn 2: Xây dựng Backend & Real-time Core (Tuần 3 - 4)
- [x] Khởi tạo NestJS WebSocket Gateway (Socket.io).
- [x] Xây dựng mô hình Server-authoritative Game Loop (Tick rate 20Hz).
- [x] Định nghĩa các gói tin trạng thái Game State và Socket Event (Pure ESM).
- [x] Xây dựng logic quản lý Room / Lobby (Tạo phòng, vào phòng, rời phòng).
- [x] Tích hợp AI Bot tự động (di chuyển và đặt bom cạnh thùng gỗ).

### 🟡 Giai đoạn 3: Xây dựng Frontend & Virtual DOM HUD (Tuần 5 - 6)
- [x] Xây dựng vòng vẽ Canvas bằng requestAnimationFrame. Chưa có số đo FPS cho bản này.
- [x] Tích hợp WebSocket Client và đồng bộ Game Loop 20Hz từ Server.
- [x] Thiết kế giao diện phòng chờ (Lobby), danh sách phòng, bảng điểm realtime bằng Virtual DOM.
- [x] Xử lý Socket Race Condition & thanh hiển thị trạng thái kết nối máy chủ.
- [x] Tích hợp bộ tổng hợp âm thanh Retro 8-bit Web Audio API (không phụ thuộc asset).
- [x] Xây dựng Landing Page giới thiệu game bằng Astro (tối ưu hiệu năng, SEO).

### 🟡 Giai đoạn 4: Tối ưu mạng & Hoàn thiện tính năng (Tuần 7 - 8)
- [ ] Cài đặt Client Prediction & Server Reconciliation (giảm giật lag mạng).
- [x] Thêm tính năng Chat realtime trong phòng và hiệu ứng âm thanh / vfx.
- [ ] Xử lý sự cố rớt mạng và cơ chế Reconnect vào trận.
- [ ] Kiểm thử hiệu năng (Stress test số lượng client kết nối đồng thời).
- [x] **Cải thiện AI Bot: Thêm lựa chọn độ khó (Easy / Medium / Hard) và UI cho host.**
- [x] Cải thiện nút “All Ready – Start” để phản hồi ngay khi tất cả người chơi sẵn sàng.
- [x] Thêm nút Back‑to‑Lobby trong HUD.
- [x] **Chế độ PvE Co-Op 20 Waves & 5 Bosses độc đáo (Forest King, Desert Serpent, Frost Golem, Inferno Titan, Void Overlord).**
- [x] **Hệ thống Đa bản đồ & Địa hình đặc sắc (Làng Mạc - Bụi cây, Sa Mạc - Cát lầy, Băng Giá - Mặt băng).**
- [x] **Cửa hàng Inter-Wave (20s countdown) & Hệ thống chỉ số RPG (HP, Defense, Speed, CDR, Coins).**

### 🟣 Giai đoạn 5: Đóng gói & Báo cáo Tốt nghiệp (Tuần 9 - 10)
- [x] Đóng gói toàn bộ hệ thống bằng Docker Compose (Server, Client, Redis, Postgres).
- [x] Thiết lập GitHub Actions CI/CD Pipeline (`.github/workflows/ci.yml`).
- [x] Đồng bộ và lưu trữ mã nguồn lên GitHub Repo chính thức (`016tandu/ThucTap`).
- [ ] Triển khai trực tuyến lên Render / Railway / Vercel.
- [ ] Viết tài liệu báo cáo thực tập tốt nghiệp (Chương 1: Tổng quan, Chương 2: Phân tích thiết kế, Chương 3: Hiện thực, Chương 4: Đánh giá).
- [ ] Chuẩn bị slide trình chiếu và kịch bản demo cho Giảng viên & Doanh nghiệp.
