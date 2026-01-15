# @tractor/game-engine

纯函数游戏规则引擎，不依赖任何网络或数据库。

## 核心设计原则

1. **纯函数**：所有游戏逻辑都是纯函数，便于测试和调试
2. **事件驱动**：状态变化通过事件应用，天然支持回放和时间旅行
3. **权威服务器**：客户端发送意图（Move），服务器验证后产生事件（Event）
4. **规则可配置**：通过 RuleConfig 支持不同地区的规则差异

## 核心 API

### 创建游戏

```typescript
import { createInitialState, RuleConfig } from '@tractor/game-engine';

const config: RuleConfig = {
  decks: 2,
  players: 4,
  allowNoTrump: false,
  allowThrow: false,
  allowBomb: true,
  tractorMinRun: 2,
  scoring: { five: 5, ten: 10, king: 10 },
  bottomMultiplierEnabled: true,
  timeoutMs: 60000,
  kittySize: 8,
};

const gameState = createInitialState(
  'game-1',
  config,
  ['player1', 'player2', 'player3', 'player4']
);
```

### 处理玩家行动

```typescript
import { decideEvents, applyEvents } from '@tractor/game-engine';

// 玩家准备
const events = decideEvents(gameState, 0, { type: 'READY' });

// 应用事件，获得新状态
const newState = applyEvents(gameState, events);

// 叫主
const callEvents = decideEvents(newState, 0, {
  type: 'CALL_TRUMP',
  suit: 'H',
  levelCardIds: ['card-1', 'card-2'],
});

// 出牌
const playEvents = decideEvents(newState, 0, {
  type: 'PLAY',
  cardIds: ['card-3', 'card-4'],
});
```

### 获取公开状态

```typescript
import { toPublicState } from '@tractor/game-engine';

// 获取玩家视角的状态（隐藏其他玩家手牌）
const publicState = toPublicState(gameState, 'player1');
```

## 游戏流程

1. **LOBBY** - 等待玩家准备
2. **DEALING** - 发牌
3. **CALL_TRUMP** - 叫主阶段
4. **SET_BOTTOM** - 庄家扣底
5. **PLAYING** - 出牌阶段
6. **SCORING** - 计分
7. **LEVEL_UP** - 升级
8. **FINISHED** - 游戏结束

## 核心概念

### 主牌（Trump）

主牌包括：
- 大王（最大）
- 小王
- 主花色的级牌
- 副花色的级牌
- 主花色的其他牌

### 牌型（Pattern）

支持的牌型：
- **SINGLE** - 单张
- **PAIR** - 对子
- **TRIPLE** - 三张
- **TRACTOR** - 拖拉机（连对、连三）
- **BOMB** - 炸弹（4张或更多相同的牌）

### 跟牌规则

1. 必须跟出相同花色类型
2. 如果手中有该花色，必须跟该花色
3. 如果能组成相同牌型，必须跟相同牌型
4. 无法跟牌时可以出其他牌（垫牌）

### 计分

- 5 = 5 分
- 10 = 10 分
- K = 10 分
- 其他牌 = 0 分

### 升级规则

根据闲家得分决定：
- < 40 分：庄家大光，升 3 级
- 40-79 分：庄家小光，升 2 级
- 80-119 分：庄家升 1 级
- 120-159 分：庄家不升级，换庄
- 160-199 分：闲家升 1 级
- ≥ 200 分：闲家升 2 级

## 测试

```bash
pnpm test
pnpm test:coverage
```

## 扩展规则

要添加新规则（如甩牌、反主等），只需：

1. 在 `RuleConfig` 中添加配置项
2. 在 `rules.ts` 中添加验证逻辑
3. 在 `engine.ts` 中处理新的行动类型
4. 添加对应的测试用例

规则引擎与网络层完全解耦，修改规则不会影响服务器或客户端代码。
