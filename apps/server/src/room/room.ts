/**
 * 房间数据结构
 */

import { GameState, GameEvent, Seat, RuleConfig } from '@tractor/game-engine';
import { Socket } from 'socket.io';

export interface PlayerConnection {
  id: string;
  name: string;
  socket: Socket;
  seat?: Seat;
}

export interface Room {
  id: string;
  players: Map<string, PlayerConnection>;
  seatByPlayer: Map<string, Seat>;
  state: GameState | null; // 游戏状态，null 表示还未开始（玩家不足）
  eventLog: GameEvent[];
  createdAt: number;
  lastActiveAt: number;
}

export const DEFAULT_RULE_CONFIG: RuleConfig = {
  decks: 2,
  players: 4,
  allowNoTrump: false,
  allowThrow: false,
  allowBomb: true,
  tractorMinRun: 2,
  scoring: {
    five: 5,
    ten: 10,
    king: 10,
  },
  bottomMultiplierEnabled: true,
  timeoutMs: 60000,
  kittySize: 8,
};
