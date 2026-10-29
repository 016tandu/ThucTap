# 🗺️ Project Filemap & Directory Structure

> Bản đồ cấu trúc thư mục toàn dự án theo chuẩn Monorepo hiện đại.

```
ThucTap/
├── .github/                       # GitHub Action CI/CD, Issue/PR Templates
├── apps/
│   ├── client/                    # Vite + Virtual DOM Frontend Application
│   │   ├── public/                # Static assets (âm thanh, sprite sheet, icons)
│   │   ├── src/
│   │   │   ├── assets/            # CSS, images nội bộ
│   │   │   ├── components/        # Virtual DOM UI Components (HUD, RoomCard, Modal, Chat)
│   │   │   ├── engine/            # Game Renderer (Canvas/WebGL, Input handler, Audio)
│   │   │   ├── hooks/             # Custom hooks (useSocket, useGameLoop, useWindowSize)
│   │   │   ├── services/          # Socket.io client, API HTTP services
│   │   │   ├── stores/            # State management (Zustand / Redux Toolkit)
│   │   │   ├── App.tsx            # Root component
│   │   │   └── main.tsx           # Entry point Vite
│   │   ├── index.html
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   ├── server/                    # NestJS Real-time Backend Application
│   │   ├── src/
│   │   │   ├── auth/              # Xác thực người dùng, JWT
│   │   │   ├── rooms/             # Quản lý danh sách phòng, lobby matchmaking
│   │   │   ├── game/              # Authoritative Game Engine & Loop
│   │   │   │   ├── entities/      # Player, Obstacle, Item models
│   │   │   │   ├── physics/       # Collision detection logic
│   │   │   │   ├── game.gateway.ts# WebSocket Gateway nhận gửi sự kiện
│   │   │   │   └── game.service.ts# Logic state loop
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── landing/                   # Astro Landing Page (SEO & Giới thiệu game)
│       ├── src/
│       │   ├── components/
│       │   └── pages/
│       ├── astro.config.mjs
│       └── package.json
│
├── packages/
│   └── shared/                    # Code chia sẻ giữa Client & Server (DRY)
│       ├── src/
│       │   ├── events.ts          # Danh sách tên Socket Events
│       │   ├── types.ts           # Type definitions cho Player, Room, GameState
│       │   └── constants.ts       # Các hằng số (TICK_RATE, MAP_SIZE)
│       ├── package.json
│       └── tsconfig.json
│
├── .editorconfig                  # Chuẩn hóa format trên mọi editor
├── .gitignore                     # Bỏ qua node_modules, build outputs, env
├── .env.example                   # Biến môi trường mẫu
├── ARCHITECTURE.md                # Tài liệu kiến trúc hệ thống
├── CONVENTIONS.md                 # Quy chuẩn đặt tên, git commit, coding style
├── FILEMAP.md                     # Bản đồ cây thư mục (File này)
├── PROGRESS.md                    # Lịch trình tiến độ thực tập
└── README.md                      # Hướng dẫn chính của dự án
```
