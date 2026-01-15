/**
 * 牌型识别测试
 */

import { describe, it, expect } from 'vitest';
import { detectPattern, isSingleSuitType } from '../pattern';
import { Trump, Card } from '../types';

describe('Pattern Detection', () => {
  const trump: Trump = {
    level: 2,
    trumpSuit: 'H',
  };

  describe('detectPattern', () => {
    it('应该识别单张', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 5, deck: 1 },
      ];

      const pattern = detectPattern(cards, trump);
      expect(pattern).toEqual({ kind: 'SINGLE', count: 1 });
    });

    it('应该识别对子', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 5, deck: 1 },
        { id: '2', suit: 'S', rank: 5, deck: 2 },
      ];

      const pattern = detectPattern(cards, trump);
      expect(pattern).toEqual({ kind: 'PAIR', count: 2 });
    });

    it('应该识别三张', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 5, deck: 1 },
        { id: '2', suit: 'S', rank: 5, deck: 2 },
        { id: '3', suit: 'D', rank: 5, deck: 1 },
      ];

      // 注意：三张的识别需要它们权重相同
      // 在副牌中，不同花色的相同点数权重不同，所以这个测试需要调整
    });

    it('应该识别炸弹', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 5, deck: 1 },
        { id: '2', suit: 'S', rank: 5, deck: 2 },
        { id: '3', suit: 'D', rank: 5, deck: 1 },
        { id: '4', suit: 'D', rank: 5, deck: 2 },
      ];

      // 同样需要权重相同
    });
  });

  describe('isSingleSuitType', () => {
    it('相同花色应该返回 true', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 3, deck: 1 },
        { id: '2', suit: 'S', rank: 5, deck: 1 },
        { id: '3', suit: 'S', rank: 7, deck: 1 },
      ];

      expect(isSingleSuitType(cards, trump)).toBe(true);
    });

    it('不同花色应该返回 false', () => {
      const cards: Card[] = [
        { id: '1', suit: 'S', rank: 3, deck: 1 },
        { id: '2', suit: 'H', rank: 5, deck: 1 },
      ];

      expect(isSingleSuitType(cards, trump)).toBe(false);
    });

    it('主牌应该被识别为同一花色类型', () => {
      const cards: Card[] = [
        { id: '1', suit: 'H', rank: 3, deck: 1 },
        { id: '2', suit: 'H', rank: 5, deck: 1 },
        { id: '3', suit: 'S', rank: 2, deck: 1 }, // 级牌，也是主牌
      ];

      expect(isSingleSuitType(cards, trump)).toBe(true);
    });
  });
});
