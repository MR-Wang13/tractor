/**
 * 牌堆创建和洗牌
 */

import { Card, Rank, Suit } from './types';

const STANDARD_RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K', 'A'];
const SUITS: Exclude<Suit, 'JOKER'>[] = ['S', 'H', 'D', 'C'];

/**
 * 创建一副完整的牌（54张）
 */
function createSingleDeck(deckNumber: 1 | 2): Card[] {
  const cards: Card[] = [];
  let idCounter = (deckNumber - 1) * 54;

  // 标准牌 4 花色 x 13 张 = 52 张
  for (const suit of SUITS) {
    for (const rank of STANDARD_RANKS) {
      cards.push({
        id: `card-${idCounter++}`,
        suit,
        rank,
        deck: deckNumber,
      });
    }
  }

  // 小王
  cards.push({
    id: `card-${idCounter++}`,
    suit: 'JOKER',
    rank: 'BJ',
    deck: deckNumber,
  });

  // 大王
  cards.push({
    id: `card-${idCounter++}`,
    suit: 'JOKER',
    rank: 'RJ',
    deck: deckNumber,
  });

  return cards;
}

/**
 * 创建两副牌（108张）
 */
export function createDoubleDeck(): Card[] {
  return [...createSingleDeck(1), ...createSingleDeck(2)];
}

/**
 * 洗牌（Fisher-Yates shuffle）
 */
export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * 发牌
 * @param deck 牌堆
 * @param playerCount 玩家数量
 * @param kittySize 底牌数量
 * @returns 每个玩家的手牌和底牌
 */
export function dealCards(
  deck: Card[],
  playerCount: number,
  kittySize: number
): {
  hands: Card[][];
  bottom: Card[];
} {
  const shuffled = shuffleDeck(deck);
  const hands: Card[][] = Array.from({ length: playerCount }, () => []);
  
  // 留出底牌
  const cardsToDeal = shuffled.slice(0, shuffled.length - kittySize);
  const bottom = shuffled.slice(shuffled.length - kittySize);

  // 轮流发牌
  cardsToDeal.forEach((card, index) => {
    hands[index % playerCount].push(card);
  });

  return { hands, bottom };
}

/**
 * 根据 ID 查找牌
 */
export function findCard(cards: Card[], cardId: string): Card | undefined {
  return cards.find(c => c.id === cardId);
}

/**
 * 根据 ID 列表查找多张牌
 */
export function findCards(cards: Card[], cardIds: string[]): Card[] {
  return cardIds.map(id => findCard(cards, id)).filter((c): c is Card => c !== undefined);
}

/**
 * 移除指定的牌
 */
export function removeCards(hand: Card[], cardsToRemove: Card[]): Card[] {
  const idsToRemove = new Set(cardsToRemove.map(c => c.id));
  return hand.filter(c => !idsToRemove.has(c.id));
}

/**
 * 检查手牌中是否包含指定的牌
 */
export function hasCards(hand: Card[], cards: Card[]): boolean {
  const handIds = new Set(hand.map(c => c.id));
  return cards.every(c => handIds.has(c.id));
}
