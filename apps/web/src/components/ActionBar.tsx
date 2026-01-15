/**
 * 操作栏组件
 */

import { Phase } from '@tractor/protocol';
import { useGameStore } from '@/store/game';
import { useState } from 'react';

interface ActionBarProps {
  phase: Phase;
  isMyTurn: boolean;
}

export default function ActionBar({ phase, isMyTurn }: ActionBarProps) {
  const { selectedCards, clearSelection, sendMove, state, showMessage } = useGameStore();
  const [callingSuit, setCallingSuit] = useState<'S' | 'H' | 'D' | 'C' | undefined>(undefined);

  const handleReady = () => {
    sendMove({ type: 'READY' });
  };

  const handleCallTrump = () => {
    if (selectedCards.size === 0) {
      showMessage('请选择级牌叫主', 'warning');
      setTimeout(() => showMessage('', 'info'), 3000);
      return;
    }

    sendMove({
      type: 'CALL_TRUMP',
      suit: callingSuit,
      levelCardIds: Array.from(selectedCards),
    });
    clearSelection();
    setCallingSuit(undefined);
  };

  const handleSetBottom = () => {
    if (!state) return;

    if (selectedCards.size !== state.bottomCount) {
      showMessage(`请选择 ${state.bottomCount} 张牌扣底`, 'warning');
      setTimeout(() => showMessage('', 'info'), 3000);
      return;
    }

    sendMove({
      type: 'SET_BOTTOM',
      cardIds: Array.from(selectedCards),
    });
    clearSelection();
  };

  const handlePlay = () => {
    if (selectedCards.size === 0) {
      showMessage('请选择要出的牌', 'warning');
      setTimeout(() => showMessage('', 'info'), 3000);
      return;
    }

    sendMove({
      type: 'PLAY',
      cardIds: Array.from(selectedCards),
    });
    clearSelection();
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-4">
      {phase === 'LOBBY' && (
        <div className="flex gap-4">
          <button
            onClick={handleReady}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            准备
          </button>
        </div>
      )}

      {phase === 'CALL_TRUMP' && isMyTurn && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <button
              onClick={() => setCallingSuit('S')}
              className={`px-4 py-2 rounded ${callingSuit === 'S' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            >
              ♠ 黑桃
            </button>
            <button
              onClick={() => setCallingSuit('H')}
              className={`px-4 py-2 rounded ${callingSuit === 'H' ? 'bg-red-600 text-white' : 'bg-gray-200'}`}
            >
              ♥ 红桃
            </button>
            <button
              onClick={() => setCallingSuit('D')}
              className={`px-4 py-2 rounded ${callingSuit === 'D' ? 'bg-red-600 text-white' : 'bg-gray-200'}`}
            >
              ♦ 方块
            </button>
            <button
              onClick={() => setCallingSuit('C')}
              className={`px-4 py-2 rounded ${callingSuit === 'C' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            >
              ♣ 梅花
            </button>
          </div>
          <div className="flex gap-4">
            <button
              onClick={handleCallTrump}
              disabled={selectedCards.size === 0}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              叫主 ({selectedCards.size} 张)
            </button>
            <button
              onClick={clearSelection}
              className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              清空
            </button>
          </div>
        </div>
      )}

      {phase === 'SET_BOTTOM' && isMyTurn && (
        <div className="flex gap-4">
          <button
            onClick={handleSetBottom}
            disabled={!state || selectedCards.size !== state.bottomCount}
            className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            扣底 ({selectedCards.size}/{state?.bottomCount || 0})
          </button>
          <button
            onClick={clearSelection}
            className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            清空
          </button>
        </div>
      )}

      {phase === 'PLAYING' && isMyTurn && (
        <div className="flex gap-4">
          <button
            onClick={handlePlay}
            disabled={selectedCards.size === 0}
            className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            出牌 ({selectedCards.size} 张)
          </button>
          <button
            onClick={clearSelection}
            className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            清空
          </button>
        </div>
      )}

      {!isMyTurn && phase !== 'LOBBY' && (
        <div className="text-center text-gray-600 py-3">
          等待其他玩家操作...
        </div>
      )}
    </div>
  );
}
