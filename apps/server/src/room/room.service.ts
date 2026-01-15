/**
 * 房间管理服务
 */

import { Injectable, Logger } from '@nestjs/common';
import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
  createInitialState,
  applyEvents,
  toPublicState,
  decideEvents,
  GameEvent,
  Move,
  Seat,
  PublicState,
} from '@tractor/game-engine';
import { Room, PlayerConnection, DEFAULT_RULE_CONFIG } from './room';

@Injectable()
export class RoomService {
  private readonly logger = new Logger(RoomService.name);
  private rooms = new Map<string, Room>();

  /**
   * 创建新房间
   */
  createRoom(roomId?: string): Room {
    const id = roomId || uuidv4();
    
    if (this.rooms.has(id)) {
      throw new Error(`房间 ${id} 已存在`);
    }

    // 房间创建时不立即初始化游戏状态，等玩家数量足够时再初始化
    const room: Room = {
      id,
      players: new Map(),
      seatByPlayer: new Map(),
      state: null,
      eventLog: [],
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
    };

    this.rooms.set(id, room);
    this.logger.log(`创建房间: ${id}`);
    
    return room;
  }

  /**
   * 获取房间
   */
  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * 获取所有房间
   */
  getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }

  /**
   * 删除房间
   */
  deleteRoom(roomId: string): void {
    this.rooms.delete(roomId);
    this.logger.log(`删除房间: ${roomId}`);
  }

  /**
   * 玩家加入房间
   */
  joinRoom(
    roomId: string,
    playerId: string,
    playerName: string,
    socket: Socket
  ): { success: boolean; room?: Room; seat?: Seat; error?: string } {
    let room = this.getRoom(roomId);
    
    if (!room) {
      // 自动创建房间
      room = this.createRoom(roomId);
    }

    // 检查房间是否已满（最多4人）
    if (room.players.size >= DEFAULT_RULE_CONFIG.players) {
      return {
        success: false,
        error: '房间已满',
      };
    }

    // 检查玩家是否已在房间中
    if (room.players.has(playerId)) {
      const existingPlayer = room.players.get(playerId)!;
      existingPlayer.socket = socket; // 更新 socket（断线重连）
      return {
        success: true,
        room,
        seat: room.seatByPlayer.get(playerId),
      };
    }

    // 分配座位
    const occupiedSeats = new Set(room.seatByPlayer.values());
    let seat: Seat | undefined;
    
    for (let s = 0; s < 4; s++) {
      if (!occupiedSeats.has(s as Seat)) {
        seat = s as Seat;
        break;
      }
    }

    if (seat === undefined) {
      return {
        success: false,
        error: '无法分配座位',
      };
    }

    // 添加玩家
    const player: PlayerConnection = {
      id: playerId,
      name: playerName,
      socket,
      seat,
    };

    room.players.set(playerId, player);
    room.seatByPlayer.set(playerId, seat);

    // 当玩家数量达到4人时，初始化游戏状态
    if (room.players.size === DEFAULT_RULE_CONFIG.players && !room.state) {
      const playerIds = Array.from(room.players.keys());
      room.state = createInitialState(room.id, DEFAULT_RULE_CONFIG, playerIds);
      this.logger.log(`房间 ${roomId} 玩家已满，初始化游戏状态`);
    }

    // 如果游戏状态已初始化，更新玩家列表
    if (room.state) {
      const statePlayer = room.state.players.find(p => p.seat === seat);
      if (statePlayer) {
        statePlayer.id = playerId;
        statePlayer.online = true;
      }
    }

    room.lastActiveAt = Date.now();
    
    this.logger.log(`玩家 ${playerId} (${playerName}) 加入房间 ${roomId}，座位 ${seat}`);

    return {
      success: true,
      room,
      seat,
    };
  }

  /**
   * 玩家离开房间
   */
  leaveRoom(roomId: string, playerId: string): void {
    const room = this.getRoom(roomId);
    if (!room) return;

    const player = room.players.get(playerId);
    if (player) {
      const seat = player.seat;
      
      // 删除玩家连接
      room.players.delete(playerId);
      
      // 释放座位
      if (seat !== undefined) {
        room.seatByPlayer.delete(playerId);
      }
      
      // 更新游戏状态
      if (room.state) {
        // 游戏已开始，只标记玩家为离线
        const statePlayer = room.state.players.find(p => p.id === playerId);
        if (statePlayer) {
          statePlayer.online = false;
        }
      }

      this.logger.log(`玩家 ${playerId} 离开房间 ${roomId}，释放座位 ${seat}`);
    }

    // 如果房间空了，立即删除或延迟删除
    if (room.players.size === 0) {
      if (!room.state) {
        // 游戏未开始，立即删除房间
        this.deleteRoom(roomId);
      } else {
        // 游戏已开始，延迟删除
        setTimeout(() => {
          const currentRoom = this.getRoom(roomId);
          if (currentRoom && currentRoom.players.size === 0) {
            this.deleteRoom(roomId);
          }
        }, 5 * 60 * 1000);
      }
    }
  }

  /**
   * 处理玩家行动
   */
  handleMove(
    roomId: string,
    playerId: string,
    move: Move,
    clientVersion: number
  ): {
    success: boolean;
    events?: GameEvent[];
    newVersion?: number;
    error?: string;
  } {
    const room = this.getRoom(roomId);
    if (!room) {
      return { success: false, error: '房间不存在' };
    }

    if (!room.state) {
      return { success: false, error: '游戏尚未开始，等待玩家加入' };
    }

    const seat = room.seatByPlayer.get(playerId);
    if (seat === undefined) {
      return { success: false, error: '玩家不在房间中' };
    }

    // 检查版本号
    if (clientVersion !== room.state.version) {
      this.logger.warn(
        `版本不匹配: 客户端 ${clientVersion}, 服务器 ${room.state.version}`
      );
      // 客户端需要重新同步
      return {
        success: false,
        error: 'VERSION_MISMATCH',
      };
    }

    // 使用规则引擎决定事件
    const events = decideEvents(room.state, seat, move);

    if (events.length === 0) {
      return { success: true, events: [], newVersion: room.state.version };
    }

    // 检查是否有错误事件
    const errorEvent = events.find(e => e.type === 'ERROR');
    if (errorEvent) {
      return {
        success: false,
        error: errorEvent.message,
      };
    }

    // 应用事件
    room.state = applyEvents(room.state, events);
    room.eventLog.push(...events);
    room.lastActiveAt = Date.now();

    this.logger.log(
      `房间 ${roomId} 处理行动，产生 ${events.length} 个事件，新版本 ${room.state.version}`
    );

    return {
      success: true,
      events,
      newVersion: room.state.version,
    };
  }

  /**
   * 获取公开状态（针对特定玩家）
   */
  getPublicState(roomId: string, playerId: string): any {
    const room = this.getRoom(roomId);
    if (!room) return undefined;

    // 如果游戏状态还未初始化（玩家不足），返回一个基本的等待状态
    if (!room.state) {
      const playerConnection = room.players.get(playerId);
      if (!playerConnection) return undefined;

      // 构建玩家列表（包含名称）
      const players = Array.from(room.players.values()).map(p => ({
        id: p.id,
        name: p.name,
        seat: p.seat!,
        team: (p.seat! % 2) as 0 | 1,
        online: true,
        ready: false,
        handCount: 0,
      }));

      return {
        phase: 'LOBBY',
        players,
        you: {
          playerId,
          seat: playerConnection.seat!,
          hand: [],
        },
        trump: { level: 2 },
        dealer: 0,
        bankerTeam: 0,
        bottomCount: 0,
        currentTrick: undefined,
        lastTrick: undefined,
        score: { banker: 0, opponent: 0 },
        levelByTeam: { 0: 2, 1: 2 },
        turn: 0,
        round: 1,
        version: 0,
      };
    }

    try {
      const publicState = toPublicState(room.state, playerId);
      
      // 添加玩家名称到公开状态
      const playersWithNames = publicState.players.map(p => {
        const playerConnection = room.players.get(p.id);
        return {
          ...p,
          name: playerConnection?.name || p.id,
        };
      });

      return {
        ...publicState,
        players: playersWithNames,
      };
    } catch (error) {
      this.logger.error(`获取公开状态失败: ${error}`);
      return undefined;
    }
  }

  /**
   * 广播事件给房间内所有玩家
   */
  broadcastEvents(room: Room, events: GameEvent[]): void {
    room.players.forEach(player => {
      player.socket.emit('events', {
        type: 'EVENTS',
        roomId: room.id,
        events,
        newVersion: room.state.version,
      });
    });
  }

  /**
   * 发送快照给特定玩家
   */
  sendSnapshot(room: Room, playerId: string): void {
    const player = room.players.get(playerId);
    if (!player) return;

    const publicState = this.getPublicState(room.id, playerId);
    if (!publicState) return;

    player.socket.emit('snapshot', {
      type: 'SNAPSHOT',
      roomId: room.id,
      state: publicState,
    });
  }

  /**
   * 广播快照给房间内所有玩家
   */
  broadcastSnapshot(room: Room): void {
    room.players.forEach(player => {
      this.sendSnapshot(room, player.id);
    });
  }

  /**
   * 清理过期房间
   */
  cleanupStaleRooms(maxAge: number = 24 * 60 * 60 * 1000): void {
    const now = Date.now();
    const staleRooms: string[] = [];

    this.rooms.forEach((room, roomId) => {
      if (now - room.lastActiveAt > maxAge) {
        staleRooms.push(roomId);
      }
    });

    staleRooms.forEach(roomId => this.deleteRoom(roomId));

    if (staleRooms.length > 0) {
      this.logger.log(`清理了 ${staleRooms.length} 个过期房间`);
    }
  }
}
