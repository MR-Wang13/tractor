'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [roomId, setRoomId] = useState('');
  const [playerName, setPlayerName] = useState('');

  const handleCreateRoom = () => {
    const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    if (playerName.trim()) {
      router.push(`/room/${newRoomId}?name=${encodeURIComponent(playerName)}`);
    } else {
      alert('请输入你的名字');
    }
  };

  const handleJoinRoom = () => {
    if (roomId.trim() && playerName.trim()) {
      router.push(`/room/${roomId}?name=${encodeURIComponent(playerName)}`);
    } else {
      alert('请输入房间号和你的名字');
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-5xl font-bold mb-2">🎴 升级/拖拉机</h1>
          <p className="text-gray-600">4人两副牌在线对战</p>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-8 space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">
              你的名字
            </label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="请输入名字"
              maxLength={20}
            />
          </div>

          <div className="pt-4 border-t">
            <button
              onClick={handleCreateRoom}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
            >
              创建新房间
            </button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">或</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              房间号
            </label>
            <input
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value.toUpperCase())}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent uppercase"
              placeholder="输入房间号"
              maxLength={6}
            />
          </div>

          <button
            onClick={handleJoinRoom}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
          >
            加入房间
          </button>
        </div>

        <div className="text-center text-sm text-gray-600">
          <p>游戏规则：</p>
          <ul className="mt-2 space-y-1">
            <li>• 4人固定对家</li>
            <li>• 2副牌共108张</li>
            <li>• 从2打到A</li>
            <li>• 支持拖拉机、对子、单张</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
