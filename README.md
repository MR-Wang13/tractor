# 升级/拖拉机 - TypeScript 全栈实现

一个完整的在线"升级"（拖拉机）纸牌游戏，采用权威服务器架构和纯函数规则引擎。

## 特性

- ✅ 权威后端防作弊
- ✅ 纯规则引擎，便于测试和扩展
- ✅ 事件驱动架构，支持回放和断线重连
- ✅ 规则可配置，支持不同地区玩法
- ✅ 实时 WebSocket 通信
- ✅ 现代化 UI 和动画

## 技术栈

### 前端
- Next.js 14 + React 18 + TypeScript
- Zustand（状态管理）
- Framer Motion（动画）
- WebSocket 客户端

### 后端
- NestJS + TypeScript
- Socket.io（WebSocket）
- Redis（可选，用于横向扩展）
- PostgreSQL（可选，用于持久化）

### 共享包
- `game-engine`：纯规则引擎
- `protocol`：消息协议和类型定义

## 项目结构

```
/apps
  /web                 # Next.js 前端应用
  /server              # NestJS 后端服务
/packages
  /game-engine         # 游戏规则引擎（纯函数）
  /protocol            # 协议定义和校验
```

## 快速开始

### 安装依赖

```bash
pnpm install
```

### 开发模式

同时启动前后端：
```bash
pnpm dev
```

或分别启动：
```bash
# 后端（端口 3001）
pnpm dev:server

# 前端（端口 3000）
pnpm dev:web
```

### 构建

```bash
pnpm build
```

### 测试

```bash
pnpm test
```

## 游戏规则

升级（拖拉机）是一种流行的中国纸牌游戏：
- 4 人游戏，2 副牌（108 张）
- 固定对家（0-2 组队，1-3 组队）
- 目标：通过得分升级，从 2 升到 A

详细规则请参考 `packages/game-engine/README.md`

## 开发指南

### 添加新规则

所有游戏规则在 `packages/game-engine` 中实现，修改规则不会影响网络层。

### 添加新消息类型

在 `packages/protocol` 中定义消息类型和 zod schema。

### 扩展功能

- 断线重连：基于事件日志自动恢复
- 回放系统：重放事件日志
- 观战模式：接收只读状态快照

## License

MIT
