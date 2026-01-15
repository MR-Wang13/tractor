/**
 * 游戏引擎 - 处理玩家行动并产生事件
 */

import {
  GameState,
  Move,
  GameEvent,
  Seat,
  ErrorCode,
  Team,
} from './types';
import { createDoubleDeck, dealCards, findCards, shuffleDeck, hasCards } from './deck';
import { validateLead, validateFollow, validateBottom, getTrickWinner } from './rules';
import { calculatePoints, getTrumpCallStrength } from './trump';
import { calculateLevelUp } from './state';

/**
 * 根据玩家行动决定产生的事件
 */
export function decideEvents(
  state: GameState,
  seat: Seat,
  move: Move
): GameEvent[] {
  const player = state.players.find(p => p.seat === seat);
  
  if (!player) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_MOVE,
        message: '玩家不存在',
      },
    ];
  }

  // 验证是否轮到该玩家
  if (state.turn !== seat && move.type !== 'READY' && move.type !== 'CHAT') {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.NOT_YOUR_TURN,
        message: '不是你的回合',
        playerId: player.id,
      },
    ];
  }

  switch (move.type) {
    case 'READY':
      return handleReady(state, player.id, seat);
    
    case 'CALL_TRUMP':
      return handleCallTrump(state, seat, move.suit, move.levelCardIds);
    
    case 'SET_BOTTOM':
      return handleSetBottom(state, seat, move.cardIds);
    
    case 'PLAY':
      return handlePlay(state, seat, move.cardIds);
    
    case 'CHAT':
      // 聊天不产生游戏事件
      return [];
  }
}

/**
 * 处理准备
 */
function handleReady(state: GameState, playerId: string, seat: Seat): GameEvent[] {
  if (state.phase !== 'LOBBY') {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_PHASE,
        message: '当前阶段不能准备',
        playerId,
      },
    ];
  }

  const player = state.players.find(p => p.id === playerId);
  if (player?.ready) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.ALREADY_READY,
        message: '已经准备',
        playerId,
      },
    ];
  }

  const events: GameEvent[] = [
    { type: 'PLAYER_READY', playerId, seat },
  ];

  // 检查是否所有人都准备好了
  const otherPlayers = state.players.filter(p => p.id !== playerId);
  if (otherPlayers.every(p => p.ready)) {
    // 开始发牌
    const deck = shuffleDeck(createDoubleDeck());
    const { hands, bottom } = dealCards(deck, state.config.players, state.config.kittySize);
    
    const handsRecord: Record<Seat, typeof hands[0]> = {
      0: hands[0],
      1: hands[1],
      2: hands[2],
      3: hands[3],
    };

    events.push({
      type: 'DEALT',
      hands: handsRecord,
      bottom,
    });
  }

  return events;
}

/**
 * 处理叫主
 */
function handleCallTrump(
  state: GameState,
  seat: Seat,
  suit: 'S' | 'H' | 'D' | 'C' | undefined,
  levelCardIds: string[]
): GameEvent[] {
  if (state.phase !== 'CALL_TRUMP') {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_PHASE,
        message: '当前阶段不能叫主',
      },
    ];
  }

  const player = state.players.find(p => p.seat === seat);
  if (!player) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_MOVE,
        message: '玩家不存在',
      },
    ];
  }

  const levelCards = findCards(player.hand, levelCardIds);
  
  if (levelCards.length === 0) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_CARDS,
        message: '没有找到级牌',
        playerId: player.id,
      },
    ];
  }

  // 验证是否都是级牌
  const currentLevel = state.levelByTeam[player.team];
  if (!levelCards.every(c => c.rank === currentLevel)) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_CARDS,
        message: '必须用当前级别的牌叫主',
        playerId: player.id,
      },
    ];
  }

  const trump = { level: currentLevel, trumpSuit: suit };
  const strength = getTrumpCallStrength(levelCards, trump);

  const events: GameEvent[] = [
    { type: 'TRUMP_CALLED', seat, trump, strength },
  ];

  // 简化：第一个叫主的就定主
  // 实际应该等待一段时间，看是否有更强的叫主
  events.push({
    type: 'TRUMP_SET',
    trump: { level: currentLevel, trumpSuit: suit },
    banker: seat,
    bankerTeam: player.team,
  });

  return events;
}

/**
 * 处理扣底
 */
function handleSetBottom(
  state: GameState,
  seat: Seat,
  cardIds: string[]
): GameEvent[] {
  if (state.phase !== 'SET_BOTTOM') {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_PHASE,
        message: '当前阶段不能扣底',
      },
    ];
  }

  if (seat !== state.dealer) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_MOVE,
        message: '只有庄家可以扣底',
      },
    ];
  }

  const player = state.players.find(p => p.seat === seat);
  if (!player) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_MOVE,
        message: '玩家不存在',
      },
    ];
  }

  // 庄家的手牌应该包含原底牌
  const allCards = [...player.hand, ...state.bottom];
  const newBottomCards = findCards(allCards, cardIds);

  const validation = validateBottom(cardIds, allCards, state.config.kittySize);
  if (!validation.valid && validation.error) {
    return [
      {
        type: 'ERROR',
        code: validation.error.code,
        message: validation.error.message,
        playerId: player.id,
      },
    ];
  }

  return [
    {
      type: 'BOTTOM_SET',
      seat,
      newBottom: newBottomCards,
    },
  ];
}

/**
 * 处理出牌
 */
function handlePlay(
  state: GameState,
  seat: Seat,
  cardIds: string[]
): GameEvent[] {
  if (state.phase !== 'PLAYING') {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_PHASE,
        message: '当前阶段不能出牌',
      },
    ];
  }

  const player = state.players.find(p => p.seat === seat);
  if (!player) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.INVALID_MOVE,
        message: '玩家不存在',
      },
    ];
  }

  const cards = findCards(player.hand, cardIds);
  
  if (cards.length !== cardIds.length) {
    return [
      {
        type: 'ERROR',
        code: ErrorCode.CARDS_NOT_IN_HAND,
        message: '出的牌不在手牌中',
        playerId: player.id,
      },
    ];
  }

  const events: GameEvent[] = [];

  // 判断是领出还是跟牌
  const isLeader = !state.currentTrick || state.currentTrick.plays.length === 0;

  if (isLeader) {
    // 验证领出牌
    const validation = validateLead(cards, player.hand, state.trump, state.config);
    if (!validation.valid && validation.error) {
      return [
        {
          type: 'ERROR',
          code: validation.error.code,
          message: validation.error.message,
          playerId: player.id,
        },
      ];
    }
  } else {
    // 验证跟牌
    const leadCards = state.currentTrick!.plays[0].cards;
    const validation = validateFollow(leadCards, cards, player.hand, state.trump, state.config);
    if (!validation.valid && validation.error) {
      return [
        {
          type: 'ERROR',
          code: validation.error.code,
          message: validation.error.message,
          playerId: player.id,
        },
      ];
    }
  }

  // 出牌事件
  events.push({
    type: 'PLAYED',
    seat,
    cards,
  });

  // 检查是否一墩结束（4个人都出了）
  const trickPlaysCount = (state.currentTrick?.plays.length || 0) + 1;
  
  if (trickPlaysCount === state.config.players) {
    // 计算赢家
    const completeTrick = {
      leader: state.currentTrick!.leader,
      plays: [...state.currentTrick!.plays, { seat, cards }],
    };
    
    const winner = getTrickWinner(completeTrick, state.trump);
    
    // 计算得分
    const allCardsInTrick = completeTrick.plays.flatMap(p => p.cards);
    const points = calculatePoints(allCardsInTrick);

    events.push({
      type: 'TRICK_ENDED',
      winner,
      points,
    });

    // 检查是否所有牌都打完了
    const remainingCards = state.players.reduce((sum, p) => {
      const cardsLeft = p.seat === seat ? p.hand.length - cards.length : p.hand.length;
      return sum + cardsLeft;
    }, 0);

    if (remainingCards === 0) {
      // 计算底牌得分
      let bottomPoints = calculatePoints(state.bottom);
      
      // 检查底牌是否被闲家抓到
      const winnerTeam = state.players.find(p => p.seat === winner)?.team;
      if (winnerTeam !== state.bankerTeam && state.config.bottomMultiplierEnabled) {
        // TODO: 根据最后一墩的牌型决定底牌倍数
        bottomPoints *= 2;
      }

      // 将底牌得分加到对应队伍
      const finalBankerScore = state.score.banker;
      const finalOpponentScore = state.score.opponent + (winnerTeam !== state.bankerTeam ? bottomPoints : 0);

      events.push({
        type: 'ROUND_ENDED',
        bankerScore: finalBankerScore,
        opponentScore: finalOpponentScore,
      });

      // 计算升级
      const bankerCurrentLevel = state.levelByTeam[state.bankerTeam];
      const opponentCurrentLevel = state.levelByTeam[1 - state.bankerTeam as Team];

      if (finalOpponentScore < 120) {
        // 庄家继续坐庄并升级
        const { newLevel } = calculateLevelUp(finalOpponentScore, bankerCurrentLevel);
        const newLevels = { ...state.levelByTeam };
        newLevels[state.bankerTeam] = newLevel;
        
        events.push({
          type: 'LEVEL_CHANGED',
          levelByTeam: newLevels,
        });
      } else {
        // 闲家上庄
        const { newLevel } = calculateLevelUp(finalBankerScore, opponentCurrentLevel);
        const newLevels = { ...state.levelByTeam };
        newLevels[1 - state.bankerTeam as Team] = newLevel;
        
        events.push({
          type: 'LEVEL_CHANGED',
          levelByTeam: newLevels,
        });
      }
    }
  }

  return events;
}
