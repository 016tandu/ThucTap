# 🎮 Real-time Online Multiplayer Web Game (Đồ Án Thực Tập Tốt Nghiệp)

> Dự án game trực tuyến đa người chơi thời gian thực được xây dựng bằng kiến trúc hiện đại, phục vụ báo cáo Thực tập tốt nghiệp ngành Công nghệ Thông tin / Kỹ thuật Phần mềm.

---

## ⚡ Tech Stack (Công nghệ sử dụng)

| Thành phần | Công nghệ chính | Mục đích |
| :--- | :--- | :--- |
| **Client Game & HUD** | **Vite**, **TypeScript**, **Virtual DOM (React/Preact)** | Giao diện điều khiển, HUD thời gian thực, Canvas với vòng vẽ requestAnimationFrame |
| **Landing & Showcase**| **Astro** | Trang landing page giới thiệu game chuẩn SEO, tốc độ cao |
| **Real-time Server** | **NestJS**, **Socket.io / WebSockets** | Máy chủ điều phối trận đấu (Server-authoritative game loop) |
| **Shared Library** | **TypeScript Monorepo** | Chia sẻ Event & Type definitions giữa Client và Server |
| **Database & Cache** | **PostgreSQL / SQLite**, **Redis** | Có trong cấu hình Compose. Phiên trận hiện lưu trong bộ nhớ máy chủ |
| **DevOps / Package** | **pnpm**, **Docker** | Quản lý gói thư viện và container hóa ứng dụng |

---

## 📚 Bộ tài liệu quy chuẩn dự án (Project Standard Docs)

* [Chiến dịch PvE phối hợp](./PVE_SPEC.md) mô tả 20 đợt, 5 thủ lĩnh, phần thưởng phá đảo và cách nghiệm thu.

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

# Cài đặt phụ thuộc cho các workspace
pnpm install

# Build package dùng chung trước khi chạy
pnpm --filter @bombarena/shared run build

# Khởi chạy server, client và landing
pnpm dev
```

---

## Chạy bản Docker để thử online

```bash
docker compose up --build -d
```

Mặc định mở game tại `http://localhost:8080`. Nginx phục vụ client và chuyển tiếp `/socket.io/` về NestJS trong mạng Compose. Port 4000 chỉ nằm trong mạng container. Redis và PostgreSQL chỉ khởi động khi chọn profile `storage`.

Khi triển khai trên máy chủ, trỏ tên miền về máy đó và đặt reverse proxy HTTPS trước `127.0.0.1:8080`. Proxy ngoài cần chuyển cả HTTP và WebSocket cho `/socket.io/`. Có thể đổi địa chỉ bind và port HTTP qua `BOMBARENA_BIND_IP` và `BOMBARENA_HTTP_PORT`. Nếu triển khai client và server ở hai địa chỉ riêng, đặt `VITE_SERVER_URL` trước khi build client.

Kiểm tra bằng hai thiết bị trên hai mạng Internet khác nhau. Vào cùng một phòng, chơi hết trận, đối chiếu người thắng và bắt đầu lại. Ngắt kết nối một người để kiểm tra phản hồi của phòng. Bản hiện tại giữ chỗ khoảng 12 giây khi đường truyền gián đoạn và khôi phục trận nếu phiên Socket.IO còn hiệu lực. Sau thời hạn này, người chơi quay về sảnh khi kết nối lại. Tải lại trang tạo phiên mới.

Kiểm tra tự động luồng nối lại bằng `node apps/client/scripts/verify-recovery.mjs <URL>` khi server đã chạy. Script tạo hai client trong một phòng riêng, gây ngắt đường truyền và kiểm tra cả trường hợp nối lại kịp lẫn hết hạn.

### Link HTTPS tạm để nghiệm thu

```powershell
$env:BOMBARENA_HTTP_PORT = '4387'
docker compose --profile preview up --build -d
docker compose logs tunnel
```

Lấy URL `trycloudflare.com` trong log sau khi tunnel báo kết nối thành công. Dùng URL đó để mở game và kiểm tra từ hai mạng. URL mới có thể được cấp khi tunnel khởi động lại. Dừng chia sẻ bằng `docker compose --profile preview stop tunnel`. Hai container game vẫn chạy cục bộ.

Sau khi có URL, kiểm tra nhanh nối lại bằng `node apps/client/scripts/verify-recovery.mjs <URL>`. Script dùng hai client trên cùng máy. Lượt nghiệm thu hai mạng vẫn cần hai thiết bị trên hai kết nối độc lập.

### Triển khai bản báo cáo lên Render

[Triển khai BombArena Online trên Render](https://render.com/deploy?repo=https://github.com/016tandu/ThucTap/tree/week-6)

Blueprint trong `render.yaml` dùng một web service gói miễn phí. NestJS phục vụ bản client đã build, endpoint `/health` và Socket.IO cùng địa chỉ. Sau khi service báo Live, dùng URL HTTPS của service để mở trò chơi. URL trong nút triển khai ở trên mở phần tạo service.

Trước khi in mã QR, mở URL sản phẩm, kiểm tra `/health` rồi chạy `node apps/client/scripts/verify-recovery.mjs <URL>`. Gói miễn phí có thể mất thời gian khởi động sau một thời gian không truy cập.
