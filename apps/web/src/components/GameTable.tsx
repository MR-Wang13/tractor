/**
 * 游戏桌面组件
 */

import { PublicState } from '@tractor/protocol';
import PlayerSeat from './PlayerSeat';
import Card from './Card';

interface GameTableProps {
  state: PublicState;
}

const SEAT_POSITIONS: Record<number, 'top' | 'right' | 'bottom' | 'left'> = {
  0: 'bottom',
  1: 'right',
  2: 'top',
  3: 'left',
};

export default function GameTable({ state }: GameTableProps) {
  const mySeat = state.you.seat;

  // 计算相对位置（以自己为底部）
  const getRelativePosition = (seat: number) => {
    const relativeSeat = (seat - mySeat + 4) % 4;
    return SEAT_POSITIONS[relativeSeat];
  };

  return (
    <div className="relative w-full h-[600px] card-table">
      {/* 玩家座位 */}
      {state.players.map((player) => (
        <PlayerSeat
          key={player.seat}
          seat={player.seat}
          name={(player as any).name || player.id}
          online={player.online}
          ready={player.ready}
          handCount={player.handCount}
          isDealer={player.seat === state.dealer}
          isCurrent={player.seat === state.turn}
          position={getRelativePosition(player.seat)}
        />
      ))}

      {/* 中央区域 */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 flex flex-col items-center justify-center">
        {/* 主牌信息 */}
        <div className="bg-white/90 rounded-lg p-4 shadow-lg mb-4">
          <div className="text-center">
            <div className="text-sm text-gray-600 mb-1">当前级别</div>
            <div className="text-3xl font-bold">
              {state.trump.level}
              {state.trump.trumpSuit && (
                <span className="ml-2">
                  {state.trump.trumpSuit === 'S' && '♠'}
                  {state.trump.trumpSuit === 'H' && '♥'}
                  {state.trump.trumpSuit === 'D' && '♦'}
                  {state.trump.trumpSuit === 'C' && '♣'}
                </span>
              )}
            </div>
          </div>
          <div className="mt-2 pt-2 border-t flex justify-between text-sm">
            <span>庄家分: {state.score.banker}</span>
            <span>闲家分: {state.score.opponent}</span>
          </div>
        </div>

        {/* 当前出的牌 */}
        {state.currentTrick && state.currentTrick.plays.length > 0 && (
          <div className="bg-white/80 rounded-lg p-4 shadow-lg max-w-md">
            <div className="text-xs text-gray-600 mb-2 text-center">
              当前墩（领出：座位 {state.currentTrick.leader}）
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              {state.currentTrick.plays.map((play, index) => (
                <div key={index} className="text-center">
                  <div className="text-xs mb-1">座位 {play.seat}</div>
                  <div className="flex gap-1">
                    {play.cards.map((card) => (
                      <Card
                        key={card.id}
                        card={card}
                        style={{ width: '50px' }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 游戏阶段提示 */}
        <div className="mt-4 text-white text-center">
          {state.phase === 'LOBBY' && (
            <div>
              <div className="text-lg mb-2">等待玩家加入...</div>
              <div className="text-sm">当前人数: {state.players.length}/4</div>
            </div>
          )}
          {state.phase === 'DEALING' && '发牌中...'}
          {state.phase === 'CALL_TRUMP' && '叫主阶段'}
          {state.phase === 'SET_BOTTOM' && '庄家扣底'}
          {state.phase === 'PLAYING' && `座位 ${state.turn} 出牌`}
          {state.phase === 'SCORING' && '结算中...'}
          {state.phase === 'LEVEL_UP' && '升级中...'}
          {state.phase === 'FINISHED' && '游戏结束'}
        </div>
      </div>
    </div>
  );
}
