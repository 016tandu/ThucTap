# 📊 Project Progress & Internship Milestones (Nhật Ký Tiến Độ)

> Nhật ký tiến độ phục vụ đánh giá thực tập tốt nghiệp theo từng tuần.

---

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
- [x] Xây dựng Client Game Engine Canvas 60 FPS (Vite + Canvas + Neon Grid).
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
