/**
 * Protocol 包入口
 */

export * from './messages';
export * from './validation';

// 重新导出 game-engine 的类型，方便使用
export type {
  GameState,
  PublicState,
  Player,
  Card,
  Trump,
  Phase,
  Move,
  GameEvent,
  Seat,
  Team,
  Level,
  RuleConfig,
} from '@tractor/game-engine';
