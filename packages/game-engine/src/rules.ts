/**
 * 跟牌规则验证
 */

import { Card, Trump, Pattern, SuitType, GameState, Seat, ErrorCode } from './types';
import { getSuitType, extractSuitCards } from './trump';
import { detectPattern, patternsMatch, getMaxFollowStructure, isSingleSuitType } from './pattern';

/**
 * 验证跟牌是否合法
 */
export function validateFollow(
  leadCards: Card[],
  followCards: Card[],
  hand: Card[],
  trump: Trump,
  config: { allowThrow: boolean }
): { valid: boolean; error?: { code: ErrorCode; message: string } } {
  // 检查牌是否都在手中
  const handIds = new Set(hand.map(c => c.id));
  if (!followCards.every(c => handIds.has(c.id))) {
    return {
      valid: false,
      error: {
        code: ErrorCode.CARDS_NOT_IN_HAND,
        message: '出的牌不在手牌中',
      },
    };
  }

  // 检查数量
  if (followCards.length !== leadCards.length) {
    return {
      valid: false,
      error: {
        code: ErrorCode.INVALID_CARDS,
        message: '出牌数量必须与领出牌数量相同',
      },
    };
  }

  // 检查牌型
  const leadPattern = detectPattern(leadCards, trump);
  const followPattern = detectPattern(followCards, trump);

  if (!leadPattern || !followPattern) {
    return {
      valid: false,
      error: {
        code: ErrorCode.INVALID_CARDS,
        message: '无效的牌型',
      },
    };
  }

  // 获取领出牌的花色类型
  if (!isSingleSuitType(leadCards, trump)) {
    return {
      valid: false,
      error: {
        code: ErrorCode.INVALID_CARDS,
        message: '领出牌必须是同一花色类型',
      },
    };
  }

  const leadSuitType = getSuitType(leadCards[0], trump);

  // 检查跟牌是否为同一花色类型
  if (!isSingleSuitType(followCards, trump)) {
    return {
      valid: false,
      error: {
        code: ErrorCode.INVALID_CARDS,
        message: '跟牌必须是同一花色类型',
      },
    };
  }

  const followSuitType = getSuitType(followCards[0], trump);

  // 提取手牌中该花色的牌
  const suitCardsInHand = extractSuitCards(hand, leadSuitType, trump);

  // 如果手中有该花色的牌，必须跟该花色
  if (suitCardsInHand.length > 0) {
    if (followSuitType !== leadSuitType) {
      return {
        valid: false,
        error: {
          code: ErrorCode.MUST_FOLLOW_SUIT,
          message: '必须跟出相同花色',
        },
      };
    }

    // 如果手中有足够的牌，必须跟足数量
    if (suitCardsInHand.length >= leadCards.length) {
      // 检查是否必须跟牌型
      const maxStructure = getMaxFollowStructure(hand, leadSuitType, leadPattern, trump);
      
      if (maxStructure.length > 0) {
        // 如果能组成相同牌型，必须跟
        const maxPattern = detectPattern(maxStructure, trump);
        if (maxPattern && patternsMatch(leadPattern, maxPattern)) {
          if (!patternsMatch(leadPattern, followPattern)) {
            return {
              valid: false,
              error: {
                code: ErrorCode.MUST_FOLLOW_SUIT,
                message: '必须跟出相同牌型',
              },
            };
          }
        }
      }
    }
  }

  return { valid: true };
}

/**
 * 验证首出牌是否合法
 */
export function validateLead(
  cards: Card[],
  hand: Card[],
  trump: Trump,
  config: { allowThrow: boolean }
): { valid: boolean; error?: { code: ErrorCode; message: string } } {
  // 检查牌是否都在手中
  const handIds = new Set(hand.map(c => c.id));
  if (!cards.every(c => handIds.has(c.id))) {
    return {
      valid: false,
      error: {
        code: ErrorCode.CARDS_NOT_IN_HAND,
        message: '出的牌不在手牌中',
      },
    };
  }

  // 检查是否为单一花色类型
  if (!isSingleSuitType(cards, trump)) {
    return {
      valid: false,
      error: {
        code: ErrorCode.INVALID_CARDS,
        message: '首出牌必须是同一花色类型',
      },
    };
  }

  // 检查牌型
  const pattern = detectPattern(cards, trump);
  if (!pattern) {
    return {
      valid: false,
      error: {
        code: ErrorCode.INVALID_CARDS,
        message: '无效的牌型',
      },
    };
  }

  // TODO: 如果允许甩牌，需要额外验证

  return { valid: true };
}

/**
 * 判断一墩的赢家
 */
export function getTrickWinner(
  trick: { leader: Seat; plays: Array<{ seat: Seat; cards: Card[] }> },
  trump: Trump
): Seat {
  if (trick.plays.length === 0) return trick.leader;

  const leadCards = trick.plays[0].cards;
  const leadSuitType = getSuitType(leadCards[0], trump);
  const leadPattern = detectPattern(leadCards, trump);

  if (!leadPattern) return trick.leader;

  let winnerSeat = trick.plays[0].seat;
  let winnerCards = leadCards;

  for (let i = 1; i < trick.plays.length; i++) {
    const { seat, cards } = trick.plays[i];
    const suitType = getSuitType(cards[0], trump);
    const pattern = detectPattern(cards, trump);

    if (!pattern) continue;

    // 只有同花色才能比较
    if (suitType !== leadSuitType) continue;

    // 只有相同牌型才能比较
    if (!patternsMatch(leadPattern, pattern)) continue;

    // 比较大小
    if (compareCards(cards, winnerCards, trump) > 0) {
      winnerSeat = seat;
      winnerCards = cards;
    }
  }

  return winnerSeat;
}

/**
 * 比较两组牌的大小
 * 返回 > 0 表示 a 大于 b，< 0 表示 a 小于 b，= 0 表示相等
 */
function compareCards(a: Card[], b: Card[], trump: Trump): number {
  const { getCardWeight } = require('./trump');
  
  // 比较第一张牌的权重
  const weightA = getCardWeight(a[0], trump);
  const weightB = getCardWeight(b[0], trump);
  
  return weightA - weightB;
}

/**
 * 验证扣底牌是否合法
 */
export function validateBottom(
  cardIds: string[],
  hand: Card[],
  kittySize: number
): { valid: boolean; error?: { code: ErrorCode; message: string } } {
  if (cardIds.length !== kittySize) {
    return {
      valid: false,
      error: {
        code: ErrorCode.INVALID_BOTTOM,
        message: `底牌数量必须是 ${kittySize} 张`,
      },
    };
  }

  const handIds = new Set(hand.map(c => c.id));
  if (!cardIds.every(id => handIds.has(id))) {
    return {
      valid: false,
      error: {
        code: ErrorCode.CARDS_NOT_IN_HAND,
        message: '扣底的牌不在手牌中',
      },
    };
  }

  return { valid: true };
}
