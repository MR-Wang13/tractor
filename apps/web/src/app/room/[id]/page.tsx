'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/store/game';
import { wsClient } from '@/lib/websocket';
import GameTable from '@/components/GameTable';
import Hand from '@/components/Hand';
import ActionBar from '@/components/ActionBar';
import type { ServerMessage } from '@tractor/protocol';

export default function RoomPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const roomId = params.id as string;
  const playerName = searchParams.get('name') || '玩家';

  const {
    state,
    playerId,
    connected,
    message,
    setRoomId,
    setPlayerId,
    setPlayerName,
    setState,
    setConnected,
    setMessage,
    reset,
  } = useGameStore();

  const [connecting, setConnecting] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let joined = false;
    let currentRoomId = roomId;

    const initConnection = async () => {
      try {
        setRoomId(roomId);
        setPlayerName(playerName);

        // 连接 WebSocket
        await wsClient.connect();
        setConnected(true);

        // 监听消息
        cleanup = wsClient.onMessage((message: ServerMessage) => {
          switch (message.type) {
            case 'JOINED':
              setPlayerId(message.playerId);
              setState(message.snapshot);
              setConnecting(false);
              break;

            case 'SNAPSHOT':
              if (message.roomId === roomId) {
                setState(message.state);
              }
              break;

            case 'PLAYER_JOINED':
              // 有新玩家加入，请求更新状态
              if (message.roomId === roomId) {
                wsClient.send({
                  type: 'GET_SNAPSHOT',
                  roomId,
                });
              }
              break;

            case 'PLAYER_LEFT':
              // 有玩家离开，请求更新状态
              if (message.roomId === roomId) {
                wsClient.send({
                  type: 'GET_SNAPSHOT',
                  roomId,
                });
              }
              break;

            case 'EVENTS':
              if (message.roomId === roomId) {
                // 事件已经在服务端应用，直接请求新快照
                wsClient.send({
                  type: 'GET_SNAPSHOT',
                  roomId,
                });
              }
              break;

            case 'ERROR':
              setMessage({ type: 'error', content: message.message });
              setTimeout(() => setMessage(null), 5000); // 5秒后自动消失
              setConnecting(false);
              console.error('服务器错误:', message);
              break;
          }
        });

        // 加入房间
        if (wsClient.isConnected()) {
          wsClient.send({
            type: 'JOIN_ROOM',
            roomId,
            playerName,
          });
          joined = true;
        }
      } catch (err) {
        console.error('连接失败:', err);
        setConnectionError('无法连接到服务器');
        setConnecting(false);
      }
    };

    // 页面卸载前发送离开消息
    const handleBeforeUnload = () => {
      if (joined && wsClient.isConnected()) {
        try {
          wsClient.send({
            type: 'LEAVE_ROOM',
            roomId: currentRoomId,
          });
        } catch (err) {
          console.error('离开房间失败:', err);
        }
      }
    };

    initConnection();
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (cleanup) cleanup();
      // 只有成功加入房间后才发送离开消息
      if (joined && wsClient.isConnected()) {
        try {
          wsClient.send({
            type: 'LEAVE_ROOM',
            roomId: currentRoomId,
          });
        } catch (err) {
          console.error('离开房间失败:', err);
        }
      }
    };
  }, [roomId, playerName, setRoomId, setPlayerName, setPlayerId, setState, setConnected, setMessage]);

  const handleLeaveRoom = () => {
    if (roomId && wsClient.isConnected()) {
      wsClient.send({
        type: 'LEAVE_ROOM',
        roomId,
      });
    }
    reset();
    router.push('/');
  };

  if (connecting) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">连接中...</p>
        </div>
      </div>
    );
  }

  if (connectionError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">❌ {connectionError}</div>
          <button
            onClick={handleLeaveRoom}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  if (!state || !playerId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }

  const isMyTurn = state.turn === state.you.seat;

  return (
    <div className="min-h-screen p-4 bg-gray-100">
      {/* 顶部栏 */}
      <div className="max-w-7xl mx-auto mb-4">
        <div className="bg-white rounded-lg shadow-lg p-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold mb-1">房间: {roomId}</h1>
            <p className="text-sm text-gray-600">
              你是座位 {state.you.seat} | 第 {state.round} 局 | 玩家: {state.players.length}/4
            </p>
            {state.phase === 'LOBBY' && state.players.length < 4 && (
              <p className="text-sm text-blue-600 mt-1">
                💡 分享房间号给好友: <span className="font-mono font-bold">{roomId}</span>
              </p>
            )}
          </div>
          <button
            onClick={handleLeaveRoom}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded-lg"
          >
            离开房间
          </button>
        </div>
      </div>

      {/* 游戏桌面 */}
      <div className="max-w-7xl mx-auto mb-4">
        <GameTable state={state} />
      </div>

      {/* 手牌区 */}
      <div className="max-w-7xl mx-auto mb-4 flex justify-center">
        <div className="bg-white rounded-lg shadow-lg p-4">
          <div className="text-sm text-gray-600 mb-2">
            你的手牌 ({state.you.hand.length} 张)
          </div>
          <Hand cards={state.you.hand} disabled={!isMyTurn && state.phase === 'PLAYING'} />
        </div>
      </div>

      {/* 消息提示 */}
      {message && message.content && (
        <div className="max-w-7xl mx-auto mb-4">
          <div 
            className={`px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 ${
              message.type === 'error' ? 'bg-red-600 text-white animate-pulse' :
              message.type === 'warning' ? 'bg-yellow-500 text-white' :
              message.type === 'success' ? 'bg-green-600 text-white' :
              'bg-blue-600 text-white'
            }`}
          >
            <span className="text-lg">
              {message.type === 'error' ? '⚠️' :
               message.type === 'warning' ? '⚠️' :
               message.type === 'success' ? '✓' :
               'ℹ️'}
            </span>
            <span className="flex-1 font-medium">{message.content}</span>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setMessage(null);
              }}
              className="text-white hover:text-gray-200 font-bold text-2xl leading-none transition-colors"
              style={{ minWidth: '24px' }}
              aria-label="关闭"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* 操作栏 */}
      <div className="max-w-7xl mx-auto">
        <ActionBar phase={state.phase} isMyTurn={isMyTurn || state.phase === 'LOBBY'} />
      </div>
    </div>
  );
}
