/**
 * 扑克牌组件
 */

import { Card as CardType } from '@tractor/protocol';
import { motion } from 'framer-motion';

interface CardProps {
  card: CardType;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const SUIT_SYMBOLS = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
  JOKER: '★',
};

const SUIT_COLORS = {
  S: '#000000',
  H: '#DC143C',
  D: '#DC143C',
  C: '#000000',
  JOKER: '#000000',
};

function getRankDisplay(rank: CardType['rank']): string {
  if (typeof rank === 'number') return rank.toString();
  if (rank === 'BJ') return 'Joker';
  if (rank === 'RJ') return 'JOKER';
  return rank;
}

export default function Card({
  card,
  selected = false,
  disabled = false,
  onClick,
  style,
}: CardProps) {
  const symbol = SUIT_SYMBOLS[card.suit];
  const color = SUIT_COLORS[card.suit];
  const rank = getRankDisplay(card.rank);

  const isJoker = card.suit === 'JOKER';
  const isRedJoker = card.rank === 'RJ';

  return (
    <motion.div
      className={`playing-card ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
      onClick={disabled ? undefined : onClick}
      style={{ ...style, overflow: 'hidden' }}
      whileHover={disabled ? {} : { scale: 1.05 }}
      whileTap={disabled ? {} : { scale: 0.95 }}
    >
      <div className="relative w-full h-full px-2 py-1 flex flex-col justify-between">
        {/* 左上角 */}
        <div className="flex flex-col items-start gap-0" style={{ color, lineHeight: '0.9' }}>
          <span className="text-xs font-bold">{rank}</span>
          <span className="text-sm">{symbol}</span>
        </div>

        {/* 中央 */}
        <div className="flex-1 flex items-center justify-center">
          {isJoker ? (
            <span
              className="text-2xl font-bold"
              style={{ color: isRedJoker ? '#DC143C' : '#000000' }}
            >
              {symbol}
            </span>
          ) : (
            <span className="text-3xl" style={{ color }}>
              {symbol}
            </span>
          )}
        </div>

        {/* 右下角（倒转） */}
        <div
          className="flex flex-col items-end gap-0 rotate-180"
          style={{ color, lineHeight: '0.9' }}
        >
          <span className="text-xs font-bold">{rank}</span>
          <span className="text-sm">{symbol}</span>
        </div>

        {/* 牌背标识 */}
        {card.deck && (
          <div className="absolute bottom-1 right-1 text-xs text-gray-400">
            {card.deck}
          </div>
        )}
      </div>
    </motion.div>
  );
}
