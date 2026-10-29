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
- [ ] Khởi tạo NestJS WebSocket Gateway (Socket.io).
- [ ] Xây dựng mô hình Server-authoritative Game Loop (Tick rate 20-30Hz).
- [ ] Định nghĩa các gói tin trạng thái Game State và Socket Event.
- [ ] Xây dựng logic quản lý Room / Lobby (Tạo phòng, vào phòng, mã PIN).

### 🟡 Giai đoạn 3: Xây dựng Frontend & Virtual DOM HUD (Tuần 5 - 6)
- [ ] Xây dựng Client Game Engine (Vite + Canvas / Pixi.js hoặc Virtual DOM UI).
- [ ] Tích hợp WebSocket Client và đồng bộ Game Loop từ Server.
- [ ] Thiết kế giao diện phòng chờ (Lobby), danh sách phòng, bảng điểm realtime bằng Virtual DOM.
- [ ] Xây dựng Landing Page giới thiệu game bằng Astro (tối ưu hiệu năng, SEO).

### 🔴 Giai đoạn 4: Tối ưu mạng & Hoàn thiện tính năng (Tuần 7 - 8)
- [ ] Cài đặt Client Prediction & Server Reconciliation (giảm giật lag mạng).
- [ ] Thêm tính năng Chat realtime trong phòng và hiệu ứng âm thanh / vfx.
- [ ] Xử lý sự cố rớt mạng và cơ chế Reconnect vào trận.
- [ ] Kiểm thử hiệu năng (Stress test số lượng client kết nối đồng thời).

### 🟣 Giai đoạn 5: Đóng gói & Báo cáo Tốt nghiệp (Tuần 9 - 10)
- [ ] Đóng gói toàn bộ hệ thống bằng Docker Compose (Server, Client, Redis/DB).
- [ ] Triển khai thử nghiệm (Render, Railway hoặc VPS cá nhân).
- [ ] Viết tài liệu báo cáo thực tập tốt nghiệp (Chương 1: Tổng quan, Chương 2: Phân tích thiết kế, Chương 3: Hiện thực, Chương 4: Đánh giá).
- [ ] Chuẩn bị slide trình chiếu và kịch bản demo cho Hội đồng chấm thi.
