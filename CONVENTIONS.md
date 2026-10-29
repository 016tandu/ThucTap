# 📐 Coding & Contribution Conventions

> Bộ quy chuẩn code và quy trình làm việc chuẩn mực phục vụ dự án Thực tập tốt nghiệp.

---

## 1. 🌿 Git Workflow & Branching Strategy

Áp dụng mô hình **Trunk-based / Feature Branching**:
* `main`: Nhánh production ổn định tuyệt đối, chỉ merge khi tính năng đã pass test.
* `develop`: Nhánh tích hợp chính trong quá trình phát triển.
* `feat/<feature-name>`: Nhánh làm tính năng mới (vd: `feat/room-lobby`, `feat/socket-sync`).
* `fix/<bug-name>`: Nhánh sửa lỗi.
* `refactor/<target>`: Nhánh tái cấu trúc code.

### 📝 Commit Message Convention (Conventional Commits)
Format chuẩn: `<type>(<scope>): <subject>`

* **`feat`**: Tính năng mới (vd: `feat(lobby): implement room password protection`)
* **`fix`**: Sửa lỗi (vd: `fix(game): fix collision detection desync`)
* **`docs`**: Cập nhật tài liệu (vd: `docs: update socket event list in README`)
* **`style`**: Format code, khoảng trắng, không ảnh hưởng logic (vd: `style: format with prettier`)
* **`refactor`**: Tái cấu trúc code mà không thay đổi chức năng bên ngoài
* **`perf`**: Cải thiện hiệu năng (vd: `perf: throttle canvas redraw events`)
* **`test`**: Bổ sung hoặc chỉnh sửa unit/integration test
* **`chore`**: Cấu hình package, build tooling (vd: `chore: update dependencies`)

---

## 2. 💻 Coding Standards (TypeScript & Virtual DOM)

### 2.1 Quy tắc đặt tên (Naming Conventions)
| Đối tượng | Quy tắc | Ví dụ |
| :--- | :--- | :--- |
| **Components** | PascalCase | `GameCanvas.tsx`, `LobbyRoomCard.tsx` |
| **Hooks / Utilities** | camelCase (bắt đầu bằng `use` với hooks) | `useSocket.ts`, `calculateScore.ts` |
| **Constants / Enums** | UPPER_SNAKE_CASE | `MAX_PLAYERS_PER_ROOM`, `SOCKET_EVENTS` |
| **Types / Interfaces** | PascalCase (tiền tố `I` cho interface nếu cần) | `PlayerState`, `RoomConfig` |
| **Files & Folders** | kebab-case (hoặc PascalCase cho UI component files) | `game-engine/`, `room-manager.ts` |

### 2.2 TypeScript Best Practices
* **Không dùng `any`:** Luôn định nghĩa interface hoặc type chặt chẽ cho Game State và WebSocket Payload.
* **Immutability (Bất biến) trong State:** Tuyệt đối không mutate trực tiếp state; dùng cơ chế bất biến để tận dụng tối đa thuật toán **Reconciliation của Virtual DOM**.
* **Strict Type Checking:** Bật `"strict": true` trong `tsconfig.json`.

---

## 3. 🌐 WebSocket Event Naming Conventions

Tất cả event qua WebSocket phải tuân theo cấu trúc phân cấp namespace: `<domain>:<action>`

```typescript
export const WS_EVENTS = {
  // Phòng chờ
  ROOM: {
    CREATE: 'room:create',
    JOIN: 'room:join',
    LEAVE: 'room:leave',
    UPDATE: 'room:update',
  },
  // Trận đấu
  GAME: {
    START: 'game:start',
    TICK: 'game:tick',          // Server gửi state định kỳ
    INPUT: 'game:player-input',  // Client gửi phím bấm
    EVENT: 'game:event',        // Sự kiện va chạm, ăn điểm
    OVER: 'game:over',
  },
} as const;
```

---

## 4. 🧹 Code Formatting & Linting
* Sử dụng **Prettier** cho formatting (2 spaces, single quotes hoặc double quotes thống nhất, no tabs).
* Sử dụng **ESLint** với config recommended cho React/Preact/Node/TypeScript.

---

## 5. 🔌 Socket Lifecycle & Connection Resilience
* **Xử lý Race Condition:** Luôn kiểm tra `if (socket.connected)` khi component mount để tránh miss sự kiện `'connect'`.
* **Trạng thái UI minh bạch:** Luôn có indicator trực quan cho người dùng biết trạng thái kết nối mạng (🟢 Online / 🔴 Disconnected).
* **Guarded Emits:** Trước khi emit sự kiện phòng/trận, luôn kiểm tra kết nối, nếu mất kết nối phải chủ động gọi `socket.connect()` và cảnh báo người dùng.

---

## 6. 🔊 Sound & Web Audio Synthesis
* Sử dụng **Web Audio API (`AudioContext`)** để tổng hợp âm thanh retro 8-bit theo thời gian thực (Zero Asset Overhead).
* Cơ chế tự động fallback khi trình duyệt yêu cầu User Interaction trước khi phát âm thanh.

---

## 7. 🤖 AI Bot Architecture
* Định danh Bot: Sử dụng prefix `bot_<timestamp>_<rand>` để phân biệt với Socket client người chơi thật.
* Vòng lặp điều khiển: Toàn bộ quyết định di chuyển và đặt bom của Bot được tính toán tại Server-authoritative Game Loop (không chạy ở client).

---

## 8. 🎮 Room Ready & Game Start UX Pattern
* **Tự động mở khóa nút Bắt đầu:** Khi tất cả thành viên trong phòng (bao gồm Bots) đều ở trạng thái `isReady === true`, toàn bộ client lập tức hiển thị nút `⚔️ BẮT ĐẦU CHIẾN NGAY!`.
* **Khử bẫy khóa Host (Host Lockout Prevention):** Cho phép bất kỳ người chơi nào đã sẵn sàng kích hoạt lệnh bắt đầu khi cả phòng đã sẵn sàng, tránh trường hợp người chơi thứ 2 bấm Sẵn sàng nhưng phải đợi vô định nếu Host chưa thao tác.


