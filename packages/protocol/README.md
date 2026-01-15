# @tractor/protocol

WebSocket 消息协议定义和校验。

## 消息类型

### 客户端 → 服务器

```typescript
// 加入房间
{
  type: 'JOIN_ROOM',
  roomId: string,
  playerName: string
}

// 发送行动
{
  type: 'MOVE',
  roomId: string,
  move: Move,
  clientVersion: number
}

// 离开房间
{
  type: 'LEAVE_ROOM',
  roomId: string
}

// 获取快照
{
  type: 'GET_SNAPSHOT',
  roomId: string
}

// 心跳
{
  type: 'PING',
  timestamp: number
}
```

### 服务器 → 客户端

```typescript
// 加入成功
{
  type: 'JOINED',
  roomId: string,
  playerId: string,
  snapshot: PublicState
}

// 状态快照
{
  type: 'SNAPSHOT',
  roomId: string,
  state: PublicState
}

// 事件广播
{
  type: 'EVENTS',
  roomId: string,
  events: GameEvent[],
  newVersion: number
}

// 错误
{
  type: 'ERROR',
  code: string,
  message: string
}

// 心跳响应
{
  type: 'PONG',
  timestamp: number
}
```

## 消息校验

使用 zod 进行消息校验：

```typescript
import { validateClientMessage } from '@tractor/protocol';

const result = validateClientMessage(data);
if (result.success) {
  const message = result.data;
  // 处理消息
} else {
  console.error('消息格式错误:', result.error);
}
```

## 版本控制

客户端和服务器使用版本号进行乐观并发控制：

1. 客户端发送行动时附带 `clientVersion`
2. 服务器检查版本号是否匹配
3. 版本不匹配时，服务器发送最新快照

这样可以防止基于过时状态的行动，同时支持断线重连。
