/**
 * WebSocket 消息定义
 */

import { Move, GameEvent, PublicState } from '@tractor/game-engine';

/**
 * 客户端发送给服务器的消息
 */
export type ClientMessage =
  | { type: 'PING'; timestamp: number }
  | { type: 'JOIN_ROOM'; roomId: string; playerName: string }
  | { type: 'LEAVE_ROOM'; roomId: string }
  | { type: 'MOVE'; roomId: string; move: Move; clientVersion: number }
  | { type: 'GET_SNAPSHOT'; roomId: string };

/**
 * 服务器发送给客户端的消息
 */
export type ServerMessage =
  | { type: 'PONG'; timestamp: number }
  | { type: 'JOINED'; roomId: string; playerId: string; snapshot: PublicState }
  | { type: 'PLAYER_JOINED'; roomId: string; playerId: string; playerName: string; seat: number }
  | { type: 'PLAYER_LEFT'; roomId: string; playerId: string }
  | { type: 'SNAPSHOT'; roomId: string; state: PublicState }
  | { type: 'EVENTS'; roomId: string; events: GameEvent[]; newVersion: number }
  | { type: 'ERROR'; code: string; message: string; details?: any };

/**
 * 房间信息
 */
export interface RoomInfo {
  id: string;
  playerCount: number;
  maxPlayers: number;
  phase: string;
  createdAt: number;
}

/**
 * 玩家信息
 */
export interface PlayerInfo {
  id: string;
  name: string;
  seat?: number;
  online: boolean;
}
