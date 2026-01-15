/**
 * 玩家座位组件
 */

import { Seat } from '@tractor/protocol';

interface PlayerSeatProps {
  seat: Seat;
  name?: string;
  online: boolean;
  ready?: boolean;
  handCount: number;
  isDealer?: boolean;
  isCurrent?: boolean;
  position: 'top' | 'right' | 'bottom' | 'left';
}

export default function PlayerSeat({
  seat,
  name = '等待中...',
  online,
  ready,
  handCount,
  isDealer,
  isCurrent,
  position,
}: PlayerSeatProps) {
  const getPositionStyles = () => {
    switch (position) {
      case 'top':
        return 'top-4 left-1/2 -translate-x-1/2';
      case 'right':
        return 'right-4 top-1/2 -translate-y-1/2';
      case 'bottom':
        return 'bottom-4 left-1/2 -translate-x-1/2';
      case 'left':
        return 'left-4 top-1/2 -translate-y-1/2';
    }
  };

  return (
    <div
      className={`absolute ${getPositionStyles()} bg-white rounded-lg shadow-lg p-4 min-w-[150px] ${
        isCurrent ? 'ring-4 ring-yellow-400' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <div
            className={`w-3 h-3 rounded-full ${
              online ? 'bg-green-500' : 'bg-gray-400'
            }`}
          ></div>
          <span className="font-bold">{name}</span>
        </div>
        {isDealer && (
          <span className="text-xs bg-yellow-500 text-white px-2 py-1 rounded">
            庄
          </span>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>座位 {seat}</span>
        <span>手牌: {handCount}</span>
      </div>

      {ready && (
        <div className="mt-2 text-xs bg-green-100 text-green-700 px-2 py-1 rounded text-center">
          已准备
        </div>
      )}

      {!online && (
        <div className="mt-2 text-xs bg-red-100 text-red-700 px-2 py-1 rounded text-center">
          离线
        </div>
      )}
    </div>
  );
}
