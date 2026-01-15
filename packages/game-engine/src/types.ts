/**
 * 核心类型定义
 */

// 花色
export type Suit = 'S' | 'H' | 'D' | 'C' | 'JOKER';

// 牌面值
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 'J' | 'Q' | 'K' | 'A' | 'BJ' | 'RJ';

// 当前级别
export type Level = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 'J' | 'Q' | 'K' | 'A';

// 卡牌
export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  deck: 1 | 2; // 第一副牌还是第二副牌
}

// 主牌信息
export interface Trump {
  level: Level;
  trumpSuit?: Exclude<Suit, 'JOKER'>; // undefined = 无主
}

// 玩家 ID
export type PlayerId = string;

// 座位号（0-3）
export type Seat = 0 | 1 | 2 | 3;

// 队伍（0 或 1）
export type Team = 0 | 1;

// 玩家信息
export interface Player {
  id: PlayerId;
  seat: Seat;
  team: Team;
  hand: Card[];
  online: boolean;
  ready?: boolean;
}

// 游戏阶段
export type Phase =
  | 'LOBBY'        // 等人/准备
  | 'DEALING'      // 发牌中
  | 'CALL_TRUMP'   // 叫主阶段
  | 'SET_BOTTOM'   // 庄家扣底
  | 'PLAYING'      // 出牌阶段
  | 'SCORING'      // 计分阶段
  | 'LEVEL_UP'     // 升级阶段
  | 'FINISHED';    // 游戏结束

// 一墩牌
export interface Trick {
  leader: Seat;
  plays: Array<{
    seat: Seat;
    cards: Card[];
  }>;
}

// 规则配置
export interface RuleConfig {
  decks: 2;
  players: 4;
  allowNoTrump: boolean;          // 是否允许无主
  allowThrow: boolean;            // 是否允许甩牌
  allowBomb: boolean;             // 是否允许炸弹
  tractorMinRun: number;          // 连对最少长度，通常 2
  scoring: {
    five: 5;
    ten: 10;
    king: 10;
  };
  bottomMultiplierEnabled: boolean; // 扣底翻倍
  timeoutMs: number;              // 超时时间
  kittySize: number;              // 底牌数量
}

// 游戏状态
export interface GameState {
  id: string;
  phase: Phase;
  config: RuleConfig;

  players: Player[];
  dealer: Seat;           // 庄家座位
  bankerTeam: Team;       // 庄家队伍
  trump: Trump;

  deck: Card[];           // 牌堆（发牌时使用）
  bottom: Card[];         // 底牌
  
  currentTrick?: Trick;   // 当前墩
  trickHistory: Trick[];  // 历史墩

  score: {
    banker: number;       // 庄家队伍得分
    opponent: number;     // 闲家队伍得分
  };
  
  levelByTeam: Record<Team, Level>; // 各队伍当前级别

  turn: Seat;             // 当前该谁出牌
  round: number;          // 当前局数
  version: number;        // 状态版本号（用于并发控制）
}

// 牌型
export type Pattern =
  | { kind: 'SINGLE'; count: 1 }
  | { kind: 'PAIR'; count: 2 }
  | { kind: 'TRIPLE'; count: 3 }
  | { kind: 'TRACTOR'; groupSize: 2 | 3; runLength: number }
  | { kind: 'BOMB'; count: number };

// 花色类型（用于判断主副）
export type SuitType = 'TRUMP' | 'S' | 'H' | 'D' | 'C';

// 玩家意图（Move）
export type Move =
  | { type: 'READY' }
  | { type: 'CALL_TRUMP'; suit?: 'S' | 'H' | 'D' | 'C'; levelCardIds: string[] }
  | { type: 'SET_BOTTOM'; cardIds: string[] }
  | { type: 'PLAY'; cardIds: string[] }
  | { type: 'CHAT'; text: string };

// 游戏事件
export type GameEvent =
  | { type: 'PLAYER_READY'; playerId: PlayerId; seat: Seat }
  | { type: 'DEALT'; hands: Record<Seat, Card[]>; bottom: Card[] }
  | { type: 'TRUMP_CALLED'; seat: Seat; trump: Partial<Trump>; strength: number }
  | { type: 'TRUMP_SET'; trump: Trump; banker: Seat; bankerTeam: Team }
  | { type: 'BOTTOM_SET'; seat: Seat; newBottom: Card[] }
  | { type: 'PLAYED'; seat: Seat; cards: Card[] }
  | { type: 'TRICK_ENDED'; winner: Seat; points: number }
  | { type: 'ROUND_ENDED'; bankerScore: number; opponentScore: number }
  | { type: 'LEVEL_CHANGED'; levelByTeam: Record<Team, Level> }
  | { type: 'PHASE_CHANGED'; phase: Phase }
  | { type: 'TURN_CHANGED'; seat: Seat }
  | { type: 'ERROR'; code: string; message: string; playerId?: PlayerId };

// 公开状态（给客户端看的，隐藏其他玩家手牌）
export interface PublicState {
  phase: Phase;
  players: Array<{
    id: PlayerId;
    seat: Seat;
    team: Team;
    online: boolean;
    ready?: boolean;
    handCount: number;
  }>;
  you: {
    playerId: PlayerId;
    seat: Seat;
    hand: Card[];
  };

  trump: Trump;
  dealer: Seat;
  bankerTeam: Team;
  bottomCount: number;
  revealedBottom?: Card[]; // 只在扣底后或游戏结束时显示

  currentTrick?: {
    leader: Seat;
    plays: Array<{
      seat: Seat;
      cards: Card[];
    }>;
  };

  lastTrick?: {
    leader: Seat;
    winner: Seat;
    plays: Array<{
      seat: Seat;
      cards: Card[];
    }>;
  };

  score: GameState['score'];
  levelByTeam: GameState['levelByTeam'];
  turn: Seat;
  round: number;
  version: number;
}

// 错误代码
export enum ErrorCode {
  INVALID_MOVE = 'INVALID_MOVE',
  NOT_YOUR_TURN = 'NOT_YOUR_TURN',
  INVALID_PHASE = 'INVALID_PHASE',
  INVALID_CARDS = 'INVALID_CARDS',
  MUST_FOLLOW_SUIT = 'MUST_FOLLOW_SUIT',
  NOT_ENOUGH_CARDS = 'NOT_ENOUGH_CARDS',
  CARDS_NOT_IN_HAND = 'CARDS_NOT_IN_HAND',
  INVALID_BOTTOM = 'INVALID_BOTTOM',
  GAME_FULL = 'GAME_FULL',
  ALREADY_READY = 'ALREADY_READY',
}
