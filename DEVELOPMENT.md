# 开发指南

## 环境要求

- Node.js >= 18
- pnpm >= 8

## 安装

```bash
pnpm install
```

## 开发

### 启动后端服务器

```bash
cd apps/server
pnpm dev
```

服务器将运行在 `http://localhost:3001`

### 启动前端开发服务器

```bash
cd apps/web
pnpm dev
```

前端将运行在 `http://localhost:3000`

### 同时启动前后端

在项目根目录：

```bash
pnpm dev
```

## 构建

```bash
# 构建所有包
pnpm build

# 构建特定包
pnpm --filter @tractor/game-engine build
pnpm --filter @tractor/server build
pnpm --filter @tractor/web build
```

## 测试

```bash
# 运行所有测试
pnpm test

# 运行 game-engine 测试
cd packages/game-engine
pnpm test

# 测试覆盖率
pnpm test:coverage
```

## 项目结构

```
/apps
  /server          # NestJS 后端
    /src
      /room        # 房间管理
      main.ts      # 入口
  /web             # Next.js 前端
    /src
      /app         # 页面
      /components  # React 组件
      /lib         # 工具库
      /store       # Zustand 状态管理

/packages
  /game-engine     # 纯规则引擎
    /src
      types.ts     # 类型定义
      deck.ts      # 牌堆管理
      trump.ts     # 主牌逻辑
      pattern.ts   # 牌型识别
      rules.ts     # 规则验证
      state.ts     # 状态管理
      engine.ts    # 游戏引擎

  /protocol        # 消息协议
    /src
      messages.ts  # 消息类型
      validation.ts # zod 校验
```

## 开发流程

### 添加新功能

1. **规则层**：在 `packages/game-engine` 添加规则逻辑
2. **协议层**：在 `packages/protocol` 定义新消息类型
3. **服务器**：在 `apps/server` 处理新消息
4. **客户端**：在 `apps/web` 添加 UI 和交互

### 修改规则

所有游戏规则都在 `packages/game-engine` 中：

1. 修改 `RuleConfig` 添加配置项
2. 在对应模块添加逻辑
3. 添加测试用例
4. 构建并测试

规则引擎是纯函数，不依赖网络或数据库，修改规则不会影响其他层。

### 调试

#### 后端调试

```bash
cd apps/server
pnpm dev
```

在 NestJS 代码中使用 `Logger`：

```typescript
import { Logger } from '@nestjs/common';

private readonly logger = new Logger(MyService.name);
this.logger.log('Message');
this.logger.error('Error');
```

#### 前端调试

使用浏览器开发者工具，WebSocket 消息会在控制台输出。

#### 规则引擎调试

编写单元测试：

```typescript
import { describe, it, expect } from 'vitest';

describe('My Feature', () => {
  it('should work', () => {
    // 测试代码
  });
});
```

## 性能优化

### 后端

- 使用 Redis 缓存房间状态
- 横向扩展多个服务器实例
- 使用 socket.io adapter 支持多实例

### 前端

- React 组件使用 `memo` 避免重渲染
- 使用 Framer Motion 的动画优化
- 手牌渲染使用虚拟化（大量牌时）

## 部署

### 后端部署

```bash
cd apps/server
pnpm build
pnpm start
```

环境变量：
- `PORT` - 服务器端口（默认 3001）
- `REDIS_URL` - Redis 连接地址（可选）
- `DATABASE_URL` - PostgreSQL 连接地址（可选）

### 前端部署

```bash
cd apps/web
pnpm build
pnpm start
```

环境变量：
- `NEXT_PUBLIC_SERVER_URL` - WebSocket 服务器地址

### Docker 部署

```dockerfile
# 后端
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm install -g pnpm
RUN pnpm install
RUN pnpm build
CMD ["pnpm", "start"]
```

## 常见问题

### WebSocket 连接失败

检查：
1. 后端服务器是否运行
2. `NEXT_PUBLIC_SERVER_URL` 是否正确
3. CORS 配置是否正确
4. 防火墙是否开放端口

### 状态不同步

检查：
1. 版本号是否匹配
2. 事件是否正确应用
3. 客户端是否收到快照

### 测试失败

确保：
1. 依赖已安装：`pnpm install`
2. 包已构建：`pnpm build`
3. 测试环境配置正确

## 贡献指南

1. Fork 项目
2. 创建功能分支
3. 提交代码
4. 编写测试
5. 提交 Pull Request

代码规范：
- 使用 TypeScript strict 模式
- 遵循 ESLint 规则
- 编写单元测试
- 添加必要的注释

## 路线图

### Phase A - 基础功能（已完成）
- ✅ 核心游戏规则
- ✅ WebSocket 通信
- ✅ 基础 UI

### Phase B - 增强功能
- ⏳ 断线重连
- ⏳ Redis 持久化
- ⏳ 房间列表
- ⏳ 对局历史

### Phase C - 高级功能
- ⏳ 甩牌规则
- ⏳ 炸弹规则
- ⏳ 观战模式
- ⏳ 回放系统
- ⏳ 天梯系统
