/**
 * 牌堆测试
 */

import { describe, it, expect } from 'vitest';
import { createDoubleDeck, shuffleDeck, dealCards } from '../deck';

describe('Deck', () => {
  describe('createDoubleDeck', () => {
    it('应该创建 108 张牌', () => {
      const deck = createDoubleDeck();
      expect(deck).toHaveLength(108);
    });

    it('应该包含两副完整的牌', () => {
      const deck = createDoubleDeck();
      
      // 检查每张标准牌有两张
      const cardCounts = new Map<string, number>();
      deck.forEach(card => {
        const key = `${card.suit}-${card.rank}`;
        cardCounts.set(key, (cardCounts.get(key) || 0) + 1);
      });

      // 大小王各 2 张
      expect(cardCounts.get('JOKER-BJ')).toBe(2);
      expect(cardCounts.get('JOKER-RJ')).toBe(2);

      // 其他牌各 2 张
      const standardRanks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K', 'A'];
      const suits = ['S', 'H', 'D', 'C'];
      
      suits.forEach(suit => {
        standardRanks.forEach(rank => {
          expect(cardCounts.get(`${suit}-${rank}`)).toBe(2);
        });
      });
    });

    it('应该有唯一的 ID', () => {
      const deck = createDoubleDeck();
      const ids = deck.map(c => c.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(deck.length);
    });
  });

  describe('shuffleDeck', () => {
    it('洗牌后应该保持相同数量', () => {
      const deck = createDoubleDeck();
      const shuffled = shuffleDeck(deck);
      expect(shuffled).toHaveLength(deck.length);
    });

    it('洗牌后应该包含所有原始牌', () => {
      const deck = createDoubleDeck();
      const shuffled = shuffleDeck(deck);
      
      const originalIds = new Set(deck.map(c => c.id));
      const shuffledIds = new Set(shuffled.map(c => c.id));
      
      expect(shuffledIds).toEqual(originalIds);
    });
  });

  describe('dealCards', () => {
    it('应该正确分配手牌和底牌', () => {
      const deck = createDoubleDeck();
      const { hands, bottom } = dealCards(deck, 4, 8);

      expect(hands).toHaveLength(4);
      expect(bottom).toHaveLength(8);
      
      // 总牌数应该等于牌堆数量
      const totalCards = hands.reduce((sum, hand) => sum + hand.length, 0) + bottom.length;
      expect(totalCards).toBe(deck.length);
    });

    it('每个玩家应该获得相同数量的牌（或差 1 张）', () => {
      const deck = createDoubleDeck();
      const { hands } = dealCards(deck, 4, 8);

      const counts = hands.map(h => h.length);
      const min = Math.min(...counts);
      const max = Math.max(...counts);
      
      expect(max - min).toBeLessThanOrEqual(1);
    });
  });
});
