/**
 * 主牌相关逻辑
 */

import { Card, Trump, Level, SuitType, Rank } from './types';

/**
 * 判断一张牌的花色类型（主牌 or 副牌）
 */
export function getSuitType(card: Card, trump: Trump): SuitType {
  // 大小王都是主牌
  if (card.suit === 'JOKER') {
    return 'TRUMP';
  }

  // 级牌（当前等级的牌）是主牌
  if (card.rank === trump.level) {
    return 'TRUMP';
  }

  // 如果有主花色，该花色是主牌
  if (trump.trumpSuit && card.suit === trump.trumpSuit) {
    return 'TRUMP';
  }

  // 否则是副牌，返回其花色
  return card.suit as SuitType;
}

/**
 * 获取牌的权重（用于排序和比较）
 * 返回值越大，牌越大
 */
export function getCardWeight(card: Card, trump: Trump): number {
  // 大王最大
  if (card.rank === 'RJ') {
    return 1000;
  }

  // 小王第二
  if (card.rank === 'BJ') {
    return 900;
  }

  // 主花色的级牌
  if (trump.trumpSuit && card.suit === trump.trumpSuit && card.rank === trump.level) {
    return 800;
  }

  // 副花色的级牌
  if (card.rank === trump.level) {
    return 700;
  }

  // 主花色的其他牌
  if (trump.trumpSuit && card.suit === trump.trumpSuit) {
    return 600 + getRankValue(card.rank);
  }

  // 副牌按面值
  return getRankValue(card.rank);
}

/**
 * 获取牌面值的数值
 */
function getRankValue(rank: Rank): number {
  if (typeof rank === 'number') {
    return rank;
  }
  switch (rank) {
    case 'J': return 11;
    case 'Q': return 12;
    case 'K': return 13;
    case 'A': return 14;
    case 'BJ': return 15;
    case 'RJ': return 16;
  }
}

/**
 * 获取牌的分数（5/10/K 有分）
 */
export function getCardPoints(card: Card): number {
  if (card.rank === 5) return 5;
  if (card.rank === 10) return 10;
  if (card.rank === 'K') return 10;
  return 0;
}

/**
 * 计算一组牌的总分
 */
export function calculatePoints(cards: Card[]): number {
  return cards.reduce((sum, card) => sum + getCardPoints(card), 0);
}

/**
 * 按权重排序手牌
 */
export function sortHand(hand: Card[], trump: Trump): Card[] {
  return [...hand].sort((a, b) => {
    const weightDiff = getCardWeight(b, trump) - getCardWeight(a, trump);
    if (weightDiff !== 0) return weightDiff;
    
    // 权重相同时，按花色和面值排序
    if (a.suit !== b.suit) {
      return a.suit.localeCompare(b.suit);
    }
    
    return getRankValue(b.rank) - getRankValue(a.rank);
  });
}

/**
 * 提取指定花色类型的牌
 */
export function extractSuitCards(hand: Card[], suitType: SuitType, trump: Trump): Card[] {
  return hand.filter(card => getSuitType(card, trump) === suitType);
}

/**
 * 将手牌按花色分组
 */
export function groupBySuit(hand: Card[], trump: Trump): Record<SuitType, Card[]> {
  const groups: Record<SuitType, Card[]> = {
    TRUMP: [],
    S: [],
    H: [],
    D: [],
    C: [],
  };

  hand.forEach(card => {
    const suitType = getSuitType(card, trump);
    groups[suitType].push(card);
  });

  // 每组内部排序
  Object.keys(groups).forEach(key => {
    groups[key as SuitType] = sortHand(groups[key as SuitType], trump);
  });

  return groups;
}

/**
 * 判断叫主的强度
 * 返回值越大，叫主强度越高
 */
export function getTrumpCallStrength(cards: Card[], trump: Partial<Trump>): number {
  if (!trump.level) return 0;
  
  const matchingCards = cards.filter(c => c.rank === trump.level);
  
  if (trump.trumpSuit) {
    // 有花色的叫主
    const suitMatches = matchingCards.filter(c => c.suit === trump.trumpSuit).length;
    return suitMatches;
  } else {
    // 无主（如果规则允许）
    return matchingCards.length;
  }
}
