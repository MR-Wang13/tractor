/**
 * 牌型识别
 */

import { Card, Trump, Pattern, SuitType } from './types';
import { getSuitType, getCardWeight, sortHand } from './trump';

/**
 * 牌组信息（用于识别牌型）
 */
interface CardGroup {
  weight: number;  // 牌的权重
  cards: Card[];   // 该权重的所有牌
}

/**
 * 将牌按权重分组
 */
function groupByWeight(cards: Card[], trump: Trump): CardGroup[] {
  const map = new Map<number, Card[]>();
  
  cards.forEach(card => {
    const weight = getCardWeight(card, trump);
    if (!map.has(weight)) {
      map.set(weight, []);
    }
    map.get(weight)!.push(card);
  });

  return Array.from(map.entries())
    .map(([weight, cards]) => ({ weight, cards }))
    .sort((a, b) => b.weight - a.weight);
}

/**
 * 检测牌型
 */
export function detectPattern(cards: Card[], trump: Trump): Pattern | null {
  if (cards.length === 0) return null;

  const groups = groupByWeight(cards, trump);

  // 单张
  if (cards.length === 1) {
    return { kind: 'SINGLE', count: 1 };
  }

  // 对子
  if (cards.length === 2 && groups.length === 1 && groups[0].cards.length === 2) {
    return { kind: 'PAIR', count: 2 };
  }

  // 三张
  if (cards.length === 3 && groups.length === 1 && groups[0].cards.length === 3) {
    return { kind: 'TRIPLE', count: 3 };
  }

  // 炸弹（4张或更多相同的牌）
  if (groups.length === 1 && groups[0].cards.length >= 4) {
    return { kind: 'BOMB', count: groups[0].cards.length };
  }

  // 拖拉机（连对或连三）
  const tractor = detectTractor(groups);
  if (tractor) {
    return tractor;
  }

  // 无法识别的牌型
  return null;
}

/**
 * 检测拖拉机（连对、连三等）
 */
function detectTractor(groups: CardGroup[]): Pattern | null {
  if (groups.length < 2) return null;

  const groupSize = groups[0].cards.length;
  
  // 所有组必须大小相同（都是对子或都是三张）
  if (groupSize < 2 || !groups.every(g => g.cards.length === groupSize)) {
    return null;
  }

  // 检查是否连续
  for (let i = 0; i < groups.length - 1; i++) {
    const diff = groups[i].weight - groups[i + 1].weight;
    // 权重差必须合理（考虑到主牌的特殊权重体系，这里简化判断）
    if (diff <= 0 || diff > 100) {
      return null;
    }
  }

  return {
    kind: 'TRACTOR',
    groupSize: groupSize as 2 | 3,
    runLength: groups.length,
  };
}

/**
 * 检查两个牌型是否匹配（用于跟牌）
 */
export function patternsMatch(lead: Pattern, follow: Pattern): boolean {
  if (lead.kind !== follow.kind) return false;

  switch (lead.kind) {
    case 'SINGLE':
    case 'PAIR':
    case 'TRIPLE':
      return true;
    
    case 'TRACTOR':
      return follow.kind === 'TRACTOR' && 
             lead.groupSize === follow.groupSize && 
             lead.runLength === follow.runLength;
    
    case 'BOMB':
      return follow.kind === 'BOMB' && follow.count >= lead.count;
  }
}

/**
 * 获取手牌中指定花色类型和牌型的最大结构
 */
export function getMaxFollowStructure(
  hand: Card[],
  suitType: SuitType,
  leadPattern: Pattern,
  trump: Trump
): Card[] {
  const suitCards = hand.filter(card => getSuitType(card, trump) === suitType);
  
  if (suitCards.length === 0) return [];

  switch (leadPattern.kind) {
    case 'SINGLE':
      return suitCards.slice(0, 1);
    
    case 'PAIR':
      return findPairs(suitCards, trump, 1).flat();
    
    case 'TRIPLE':
      return findTriples(suitCards, trump, 1).flat();
    
    case 'TRACTOR':
      return findTractors(
        suitCards,
        trump,
        leadPattern.groupSize,
        leadPattern.runLength
      ).flat();
    
    case 'BOMB':
      return findBombs(suitCards, trump, leadPattern.count).flat();
  }
}

/**
 * 查找对子
 */
function findPairs(cards: Card[], trump: Trump, count: number): Card[][] {
  const groups = groupByWeight(cards, trump);
  return groups
    .filter(g => g.cards.length >= 2)
    .slice(0, count)
    .map(g => g.cards.slice(0, 2));
}

/**
 * 查找三张
 */
function findTriples(cards: Card[], trump: Trump, count: number): Card[][] {
  const groups = groupByWeight(cards, trump);
  return groups
    .filter(g => g.cards.length >= 3)
    .slice(0, count)
    .map(g => g.cards.slice(0, 3));
}

/**
 * 查找拖拉机
 */
function findTractors(
  cards: Card[],
  trump: Trump,
  groupSize: number,
  runLength: number
): Card[][] {
  const groups = groupByWeight(cards, trump)
    .filter(g => g.cards.length >= groupSize);

  for (let i = 0; i <= groups.length - runLength; i++) {
    const slice = groups.slice(i, i + runLength);
    
    // 检查是否连续
    let isConsecutive = true;
    for (let j = 0; j < slice.length - 1; j++) {
      const diff = slice[j].weight - slice[j + 1].weight;
      if (diff <= 0 || diff > 100) {
        isConsecutive = false;
        break;
      }
    }

    if (isConsecutive) {
      return slice.map(g => g.cards.slice(0, groupSize));
    }
  }

  return [];
}

/**
 * 查找炸弹
 */
function findBombs(cards: Card[], trump: Trump, minCount: number): Card[][] {
  const groups = groupByWeight(cards, trump);
  return groups
    .filter(g => g.cards.length >= minCount)
    .map(g => g.cards);
}

/**
 * 验证出牌是否符合单一花色类型
 */
export function isSingleSuitType(cards: Card[], trump: Trump): boolean {
  if (cards.length === 0) return true;
  const suitType = getSuitType(cards[0], trump);
  return cards.every(card => getSuitType(card, trump) === suitType);
}
