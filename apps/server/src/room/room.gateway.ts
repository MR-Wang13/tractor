/**
 * WebSocket Gateway
 */

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { RoomService } from './room.service';
import { ClientMessage, ServerMessage } from '@tractor/protocol';
import { validateClientMessage } from '@tractor/protocol';

@WebSocketGateway({
  cors: {
    origin: '*', // 生产环境应该限制域名
  },
})
export class RoomGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RoomGateway.name);
  private readonly socketToPlayer = new Map<string, string>(); // socket.id -> playerId
  private readonly playerToRoom = new Map<string, string>(); // playerId -> roomId

  constructor(private readonly roomService: RoomService) {
    // 定期清理过期房间
    setInterval(() => {
      this.roomService.cleanupStaleRooms();
    }, 60 * 60 * 1000); // 每小时清理一次
  }

  handleConnection(client: Socket) {
    this.logger.log(`客户端连接: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`客户端断开: ${client.id}`);
    
    const playerId = this.socketToPlayer.get(client.id);
    if (playerId) {
      const roomId = this.playerToRoom.get(playerId);
      if (roomId) {
        this.handleLeaveRoom(client, { type: 'LEAVE_ROOM', roomId });
      }
      this.socketToPlayer.delete(client.id);
      this.playerToRoom.delete(playerId);
    }
  }

  @SubscribeMessage('message')
  handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: unknown
  ): void {
    const validation = validateClientMessage(data);
    
    if (!validation.success) {
      this.sendError(client, 'INVALID_MESSAGE', '无效的消息格式', validation.error);
      return;
    }

    const message = validation.data!;

    switch (message.type) {
      case 'PING':
        this.handlePing(client, message);
        break;
      case 'JOIN_ROOM':
        this.handleJoinRoom(client, message);
        break;
      case 'LEAVE_ROOM':
        this.handleLeaveRoom(client, message);
        break;
      case 'MOVE':
        this.handleMove(client, message);
        break;
      case 'GET_SNAPSHOT':
        this.handleGetSnapshot(client, message);
        break;
    }
  }

  private handlePing(client: Socket, message: Extract<ClientMessage, { type: 'PING' }>) {
    const response: ServerMessage = {
      type: 'PONG',
      timestamp: message.timestamp,
    };
    client.emit('message', response);
  }

  private handleJoinRoom(
    client: Socket,
    message: Extract<ClientMessage, { type: 'JOIN_ROOM' }>
  ) {
    const playerId = uuidv4();
    const { roomId, playerName } = message;

    const result = this.roomService.joinRoom(roomId, playerId, playerName, client);

    if (!result.success) {
      this.sendError(client, 'JOIN_FAILED', result.error || '加入房间失败');
      return;
    }

    // 记录映射关系
    this.socketToPlayer.set(client.id, playerId);
    this.playerToRoom.set(playerId, roomId);

    // 让客户端加入 socket.io 房间
    client.join(roomId);

    // 发送加入成功消息
    const publicState = this.roomService.getPublicState(roomId, playerId);
    if (publicState) {
      const response: ServerMessage = {
        type: 'JOINED',
        roomId,
        playerId,
        snapshot: publicState,
      };
      client.emit('message', response);
    }

    // 通知其他玩家
    const notification: ServerMessage = {
      type: 'PLAYER_JOINED',
      roomId,
      playerId,
      playerName,
      seat: result.seat!,
    };
    client.to(roomId).emit('message', notification);

    // 广播更新后的状态给房间内所有其他玩家
    if (result.room) {
      result.room.players.forEach((player) => {
        if (player.id !== playerId) {
          this.roomService.sendSnapshot(result.room!, player.id);
        }
      });
    }

    this.logger.log(`玩家 ${playerId} 加入房间 ${roomId}`);
  }

  private handleLeaveRoom(
    client: Socket,
    message: Extract<ClientMessage, { type: 'LEAVE_ROOM' }>
  ) {
    const playerId = this.socketToPlayer.get(client.id);
    if (!playerId) return;

    const { roomId } = message;
    
    // 先获取房间信息
    const room = this.roomService.getRoom(roomId);

    // 离开房间
    this.roomService.leaveRoom(roomId, playerId);

    // 清理映射关系
    this.socketToPlayer.delete(client.id);
    this.playerToRoom.delete(playerId);

    // 离开 socket.io 房间
    client.leave(roomId);

    // 通知其他玩家
    const notification: ServerMessage = {
      type: 'PLAYER_LEFT',
      roomId,
      playerId,
    };
    client.to(roomId).emit('message', notification);

    // 广播更新后的状态给房间内剩余的玩家
    if (room) {
      room.players.forEach((player) => {
        if (player.id !== playerId) {
          this.roomService.sendSnapshot(room, player.id);
        }
      });
    }

    this.logger.log(`玩家 ${playerId} 离开房间 ${roomId}`);
  }

  private handleMove(
    client: Socket,
    message: Extract<ClientMessage, { type: 'MOVE' }>
  ) {
    const playerId = this.socketToPlayer.get(client.id);
    if (!playerId) {
      this.sendError(client, 'NOT_IN_ROOM', '你不在任何房间中');
      return;
    }

    const { roomId, move, clientVersion } = message;

    const result = this.roomService.handleMove(roomId, playerId, move, clientVersion);

    if (!result.success) {
      if (result.error === 'VERSION_MISMATCH') {
        // 发送最新快照
        this.handleGetSnapshot(client, { type: 'GET_SNAPSHOT', roomId });
      } else {
        this.sendError(client, 'MOVE_FAILED', result.error || '行动失败');
      }
      return;
    }

    // 广播事件给所有玩家
    if (result.events && result.events.length > 0) {
      const room = this.roomService.getRoom(roomId);
      if (room) {
        this.roomService.broadcastEvents(room, result.events);
      }
    }
  }

  private handleGetSnapshot(
    client: Socket,
    message: Extract<ClientMessage, { type: 'GET_SNAPSHOT' }>
  ) {
    const playerId = this.socketToPlayer.get(client.id);
    if (!playerId) {
      this.sendError(client, 'NOT_IN_ROOM', '你不在任何房间中');
      return;
    }

    const { roomId } = message;
    const room = this.roomService.getRoom(roomId);
    
    if (!room) {
      this.sendError(client, 'ROOM_NOT_FOUND', '房间不存在');
      return;
    }

    this.roomService.sendSnapshot(room, playerId);
  }

  private sendError(client: Socket, code: string, message: string, details?: any) {
    const response: ServerMessage = {
      type: 'ERROR',
      code,
      message,
      details,
    };
    client.emit('message', response);
  }
}
