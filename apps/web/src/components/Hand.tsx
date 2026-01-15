/**
 * 手牌组件
 */

import { Card as CardType } from '@tractor/protocol';
import Card from './Card';
import { useGameStore } from '@/store/game';

interface HandProps {
  cards: CardType[];
  disabled?: boolean;
}

export default function Hand({ cards, disabled = false }: HandProps) {
  const { selectedCards, toggleCardSelection } = useGameStore();

  if (cards.length === 0) {
    return (
      <div className="h-32 flex items-center justify-center text-gray-400">
        暂无手牌
      </div>
    );
  }

  // 计算重叠偏移
  const cardWidth = 80;
  const cardHeight = 112; // 80 * 3.5 / 2.5
  
  // 根据卡牌数量动态调整重叠距离
  let overlap = 50;
  if (cards.length > 20) {
    overlap = Math.max(15, Math.min(50, 800 / cards.length));
  }
  
  const totalWidth = cardWidth + (cards.length - 1) * overlap;

  return (
    <div 
      className="relative mx-auto" 
      style={{ 
        height: `${cardHeight + 20}px`, 
        width: `${Math.min(totalWidth, 1200)}px`,
        minWidth: `${cardWidth}px`
      }}
    >
      {cards.map((card, index) => {
        const isSelected = selectedCards.has(card.id);
        
        return (
          <div
            key={card.id}
            className="absolute transition-all duration-200"
            style={{
              left: `${index * overlap}px`,
              top: isSelected ? '-20px' : '0',
              zIndex: isSelected ? 1000 + index : index,
            }}
          >
            <Card
              card={card}
              selected={isSelected}
              disabled={disabled}
              onClick={() => !disabled && toggleCardSelection(card.id)}
              style={{ width: `${cardWidth}px`, height: `${cardHeight}px` }}
            />
          </div>
        );
      })}
    </div>
  );
}
