/**
 * WebSocket 客户端
 */

import { io, Socket } from 'socket.io-client';
import type { ClientMessage, ServerMessage } from '@tractor/protocol';

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3001';

export class WebSocketClient {
  private socket: Socket | null = null;
  private messageHandlers: Set<(message: ServerMessage) => void> = new Set();

  connect(): Promise<void> {
    // 如果已经连接，直接返回
    if (this.socket?.connected) {
      console.log('WebSocket 已经连接，跳过重复连接');
      return Promise.resolve();
    }

    // 如果有旧连接但未连接，先断开
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    return new Promise((resolve, reject) => {
      this.socket = io(SERVER_URL, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      });

      this.socket.on('connect', () => {
        console.log('WebSocket 已连接');
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('WebSocket 连接错误:', error);
        reject(error);
      });

      this.socket.on('message', (message: ServerMessage) => {
        console.log('收到消息:', message);
        this.messageHandlers.forEach(handler => handler(message));
      });

      // 快捷事件监听
      this.socket.on('events', (message: ServerMessage) => {
        this.messageHandlers.forEach(handler => handler(message));
      });

      this.socket.on('snapshot', (message: ServerMessage) => {
        this.messageHandlers.forEach(handler => handler(message));
      });

      this.socket.on('disconnect', () => {
        console.log('WebSocket 已断开');
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  send(message: ClientMessage): void {
    if (!this.socket) {
      throw new Error('WebSocket 未连接');
    }
    console.log('发送消息:', message);
    this.socket.emit('message', message);
  }

  onMessage(handler: (message: ServerMessage) => void): () => void {
    this.messageHandlers.add(handler);
    return () => {
      this.messageHandlers.delete(handler);
    };
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

// 单例
export const wsClient = new WebSocketClient();
