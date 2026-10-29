# 🎮 Real-time Online Multiplayer Web Game (Đồ Án Thực Tập Tốt Nghiệp)

> Dự án game trực tuyến đa người chơi thời gian thực được xây dựng bằng kiến trúc hiện đại, phục vụ báo cáo Thực tập tốt nghiệp ngành Công nghệ Thông tin / Kỹ thuật Phần mềm.

---

## ⚡ Tech Stack (Công nghệ sử dụng)

| Thành phần | Công nghệ chính | Mục đích |
| :--- | :--- | :--- |
| **Client Game & HUD** | **Vite**, **TypeScript**, **Virtual DOM (React/Preact)** | Giao diện điều khiển, HUD thời gian thực, Canvas 60 FPS |
| **Landing & Showcase**| **Astro** | Trang landing page giới thiệu game chuẩn SEO, tốc độ cao |
| **Real-time Server** | **NestJS**, **Socket.io / WebSockets** | Máy chủ điều phối trận đấu (Server-authoritative game loop) |
| **Shared Library** | **TypeScript Monorepo** | Chia sẻ Event & Type definitions giữa Client và Server |
| **Database & Cache** | **PostgreSQL / SQLite**, **Redis** | Lưu trữ thông tin tài khoản, bảng xếp hạng và phiên kết nối |
| **DevOps / Package** | **pnpm**, **Docker** | Quản lý gói thư viện và container hóa ứng dụng |

---

## 📚 Bộ tài liệu quy chuẩn dự án (Project Standard Docs)

Dự án được tổ chức theo tiêu chuẩn kỹ thuật chuyên nghiệp:

* 📐 [**CONVENTIONS.md**](./CONVENTIONS.md): Quy chuẩn viết code, quy tắc đặt tên, Conventional Commits và Git Workflow.
* 📊 [**PROGRESS.md**](./PROGRESS.md): Lịch trình tiến độ thực tập theo từng tuần (nộp cho Giảng viên / Doanh nghiệp).
* 🏗️ [**ARCHITECTURE.md**](./ARCHITECTURE.md): Phân tích thiết kế hệ thống, luồng dữ liệu WebSocket và cơ chế chống gian lận.
* 🗺️ [**FILEMAP.md**](./FILEMAP.md): Bản đồ cấu trúc thư mục chi tiết của dự án.
* ⚙️ [**.env.example**](./.env.example): Mẫu biến môi trường cho Client và Server.

---

## 🚀 Hướng dẫn khởi động nhanh (Quick Start)

### Yêu cầu môi trường
* **Node.js**: >= 20.x (Đã kiểm tra tương thích Node v24)
* **Package Manager**: `pnpm` (khuyến nghị) hoặc `npm` / `yarn` / `bun`

### Cài đặt và chạy dự án
```bash
# Di chuyển vào thư mục dự án
cd ThucTap

# Cài đặt toàn bộ dependencies (sắp tới khi khởi tạo workspaces)
pnpm install

# Khởi chạy đồng thời Server và Client
pnpm dev
```

---

## 👤 Thông tin thực tập
* **Sinh viên thực hiện:** 016tandu
* **Học phần:** Thực tập tốt nghiệp
* **Thời gian thực hiện:** 2026
