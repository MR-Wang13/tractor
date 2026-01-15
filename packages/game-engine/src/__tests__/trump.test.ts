/**
 * 主牌逻辑测试
 */

import { describe, it, expect } from 'vitest';
import { getSuitType, getCardWeight, calculatePoints, sortHand } from '../trump';
import { Trump, Card } from '../types';

describe('Trump Logic', () => {
  const trump: Trump = {
    level: 2,
    trumpSuit: 'H',
  };

  describe('getSuitType', () => {
    it('大小王应该是主牌', () => {
      const bigJoker: Card = { id: '1', suit: 'JOKER', rank: 'RJ', deck: 1 };
      const smallJoker: Card = { id: '2', suit: 'JOKER', rank: 'BJ', deck: 1 };
      
      expect(getSuitType(bigJoker, trump)).toBe('TRUMP');
      expect(getSuitType(smallJoker, trump)).toBe('TRUMP');
    });

    it('级牌应该是主牌', () => {
      const levelCard: Card = { id: '3', suit: 'S', rank: 2, deck: 1 };
      expect(getSuitType(levelCard, trump)).toBe('TRUMP');
    });

    it('主花色应该是主牌', () => {
      const trumpSuitCard: Card = { id: '4', suit: 'H', rank: 5, deck: 1 };
      expect(getSuitType(trumpSuitCard, trump)).toBe('TRUMP');
    });

    it('副牌应该返回花色', () => {
      const sideCard: Card = { id: '5', suit: 'S', rank: 5, deck: 1 };
      expect(getSuitType(sideCard, trump)).toBe('S');
    });
  });

  describe('getCardWeight', () => {
    it('大王权重最大', () => {
      const bigJoker: Card = { id: '1', suit: 'JOKER', rank: 'RJ', deck: 1 };
      const smallJoker: Card = { id: '2', suit: 'JOKER', rank: 'BJ', deck: 1 };
      
      expect(getCardWeight(bigJoker, trump)).toBeGreaterThan(getCardWeight(smallJoker, trump));
    });

    it('主花色的级牌权重大于副花色的级牌', () => {
      const trumpLevel: Card = { id: '1', suit: 'H', rank: 2, deck: 1 };
      const sideLevel: Card = { id: '2', suit: 'S', rank: 2, deck: 1 };
      
      expect(getCardWeight(trumpLevel, trump)).toBeGreaterThan(getCardWeight(sideLevel, trump));
    });

    it('主牌权重大于副牌', () => {
      const trumpCard: Card = { id: '1', suit: 'H', rank: 5, deck: 1 };
      const sideCard: Card = { id: '2', suit: 'S', rank: 'A', deck: 1 };
      
      expect(getCardWeight(trumpCard, trump)).toBeGreaterThan(getCardWeight(sideCard, trump));
    });
  });

  describe('calculatePoints', () => {
    it('应该正确计算 5 的分数', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 5, deck: 1 },
        { id: '2', suit: 'H', rank: 5, deck: 1 },
      ];
      expect(calculatePoints(cards)).toBe(10);
    });

    it('应该正确计算 10 的分数', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 10, deck: 1 },
        { id: '2', suit: 'H', rank: 10, deck: 1 },
      ];
      expect(calculatePoints(cards)).toBe(20);
    });

    it('应该正确计算 K 的分数', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 'K', deck: 1 },
        { id: '2', suit: 'H', rank: 'K', deck: 1 },
      ];
      expect(calculatePoints(cards)).toBe(20);
    });

    it('无分牌应该返回 0', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 3, deck: 1 },
        { id: '2', suit: 'H', rank: 7, deck: 1 },
      ];
      expect(calculatePoints(cards)).toBe(0);
    });

    it('应该正确计算混合牌的分数', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 5, deck: 1 },
        { id: '2', suit: 'H', rank: 10, deck: 1 },
        { id: '3', suit: 'D', rank: 'K', deck: 1 },
        { id: '4', suit: 'C', rank: 3, deck: 1 },
      ];
      expect(calculatePoints(cards)).toBe(25); // 5 + 10 + 10 + 0
    });
  });

  describe('sortHand', () => {
    it('应该按权重从大到小排序', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 3, deck: 1 },
        { id: '2', suit: 'JOKER', rank: 'RJ', deck: 1 },
        { id: '3', suit: 'H', rank: 5, deck: 1 },
        { id: '4', suit: 'S', rank: 2, deck: 1 },
      ];

      const sorted = sortHand(cards, trump);
      
      // 大王应该在最前面
      expect(sorted[0].rank).toBe('RJ');
      // 主花色应该在副牌之前
      expect(getSuitType(sorted[1], trump)).toBe('TRUMP');
    });
  });
});
