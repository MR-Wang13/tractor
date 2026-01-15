/**
 * 状态管理和事件处理
 */

import {
  GameState,
  RuleConfig,
  PlayerId,
  Player,
  Seat,
  Team,
  Phase,
  GameEvent,
  Trump,
  Level,
  Card,
  PublicState,
} from './types';
import { createDoubleDeck, dealCards, findCards, removeCards, hasCards } from './deck';
import { calculatePoints } from './trump';

/**
 * 创建初始游戏状态
 */
export function createInitialState(
  gameId: string,
  config: RuleConfig,
  playerIds: PlayerId[]
): GameState {
  if (playerIds.length !== config.players) {
    throw new Error(`需要 ${config.players} 个玩家`);
  }

  const players: Player[] = playerIds.map((id, index) => ({
    id,
    seat: index as Seat,
    team: (index % 2) as Team,
    hand: [],
    online: true,
    ready: false,
  }));

  return {
    id: gameId,
    phase: 'LOBBY',
    config,
    players,
    dealer: 0,
    bankerTeam: 0,
    trump: { level: 2 },
    deck: [],
    bottom: [],
    trickHistory: [],
    score: { banker: 0, opponent: 0 },
    levelByTeam: { 0: 2, 1: 2 },
    turn: 0,
    round: 1,
    version: 0,
  };
}

/**
 * 应用单个事件到状态
 */
export function applyEvent(state: GameState, event: GameEvent): GameState {
  const newState = { ...state };

  switch (event.type) {
    case 'PLAYER_READY': {
      const player = newState.players.find(p => p.id === event.playerId);
      if (player) {
        player.ready = true;
      }
      
      // 如果所有人都准备好了，开始发牌
      if (newState.players.every(p => p.ready)) {
        newState.phase = 'DEALING';
      }
      break;
    }

    case 'DEALT': {
      // 分配手牌
      Object.entries(event.hands).forEach(([seatStr, cards]) => {
        const seat = parseInt(seatStr) as Seat;
        const player = newState.players.find(p => p.seat === seat);
        if (player) {
          player.hand = cards;
        }
      });
      
      newState.bottom = event.bottom;
      newState.phase = 'CALL_TRUMP';
      newState.turn = newState.dealer;
      break;
    }

    case 'TRUMP_CALLED': {
      // 记录叫主（可能被更强的叫主覆盖）
      // 这里简化处理，实际应该记录叫主历史
      break;
    }

    case 'TRUMP_SET': {
      newState.trump = event.trump;
      newState.dealer = event.banker;
      newState.bankerTeam = event.bankerTeam;
      newState.phase = 'SET_BOTTOM';
      newState.turn = event.banker;
      break;
    }

    case 'BOTTOM_SET': {
      const player = newState.players.find(p => p.seat === event.seat);
      if (player) {
        // 庄家用新底牌替换原底牌
        player.hand = removeCards(player.hand, newState.bottom);
        player.hand.push(...event.newBottom);
        newState.bottom = event.newBottom;
      }
      
      newState.phase = 'PLAYING';
      newState.turn = event.seat;
      newState.currentTrick = {
        leader: event.seat,
        plays: [],
      };
      break;
    }

    case 'PLAYED': {
      const player = newState.players.find(p => p.seat === event.seat);
      if (player) {
        player.hand = removeCards(player.hand, event.cards);
      }

      if (!newState.currentTrick) {
        newState.currentTrick = {
          leader: event.seat,
          plays: [],
        };
      }

      newState.currentTrick.plays.push({
        seat: event.seat,
        cards: event.cards,
      });

      // 移动到下一个玩家
      newState.turn = ((event.seat + 1) % 4) as Seat;
      break;
    }

    case 'TRICK_ENDED': {
      if (newState.currentTrick) {
        newState.trickHistory.push(newState.currentTrick);
        
        // 计分
        const winnerTeam = newState.players.find(p => p.seat === event.winner)?.team;
        if (winnerTeam !== undefined) {
          if (winnerTeam === newState.bankerTeam) {
            newState.score.banker += event.points;
          } else {
            newState.score.opponent += event.points;
          }
        }
      }

      // 下一墩由赢家领出
      newState.turn = event.winner;
      newState.currentTrick = {
        leader: event.winner,
        plays: [],
      };

      // 检查是否打完了
      const allHandsEmpty = newState.players.every(p => p.hand.length === 0);
      if (allHandsEmpty) {
        newState.phase = 'SCORING';
      }
      break;
    }

    case 'ROUND_ENDED': {
      newState.score.banker = event.bankerScore;
      newState.score.opponent = event.opponentScore;
      newState.phase = 'LEVEL_UP';
      break;
    }

    case 'LEVEL_CHANGED': {
      newState.levelByTeam = event.levelByTeam;
      
      // 检查是否有队伍到达 A
      const hasWinner = Object.values(event.levelByTeam).some(level => level === 'A');
      if (hasWinner) {
        newState.phase = 'FINISHED';
      } else {
        // 开始新一局
        newState.round++;
        newState.phase = 'LOBBY';
        newState.players.forEach(p => {
          p.hand = [];
          p.ready = false;
        });
        newState.score = { banker: 0, opponent: 0 };
        newState.trickHistory = [];
        newState.currentTrick = undefined;
      }
      break;
    }

    case 'PHASE_CHANGED': {
      newState.phase = event.phase;
      break;
    }

    case 'TURN_CHANGED': {
      newState.turn = event.seat;
      break;
    }

    case 'ERROR': {
      // 错误事件不改变状态
      break;
    }
  }

  return newState;
}

/**
 * 应用多个事件
 */
export function applyEvents(state: GameState, events: GameEvent[]): GameState {
  let newState = state;
  for (const event of events) {
    newState = applyEvent(newState, event);
  }
  newState.version++;
  return newState;
}

/**
 * 转换为公开状态（对特定玩家）
 */
export function toPublicState(state: GameState, viewerId: PlayerId): PublicState {
  const viewer = state.players.find(p => p.id === viewerId);
  
  if (!viewer) {
    throw new Error('玩家不在游戏中');
  }

  return {
    phase: state.phase,
    players: state.players.map(p => ({
      id: p.id,
      seat: p.seat,
      team: p.team,
      online: p.online,
      ready: p.ready,
      handCount: p.hand.length,
    })),
    you: {
      playerId: viewer.id,
      seat: viewer.seat,
      hand: viewer.hand,
    },
    trump: state.trump,
    dealer: state.dealer,
    bankerTeam: state.bankerTeam,
    bottomCount: state.bottom.length,
    revealedBottom: state.phase === 'SCORING' || state.phase === 'LEVEL_UP' || state.phase === 'FINISHED'
      ? state.bottom
      : undefined,
    currentTrick: state.currentTrick,
    lastTrick: state.trickHistory.length > 0
      ? {
          leader: state.trickHistory[state.trickHistory.length - 1].leader,
          winner: 0, // TODO: 计算赢家
          plays: state.trickHistory[state.trickHistory.length - 1].plays,
        }
      : undefined,
    score: state.score,
    levelByTeam: state.levelByTeam,
    turn: state.turn,
    round: state.round,
    version: state.version,
  };
}

/**
 * 获取下一个等级
 */
export function getNextLevel(current: Level, increment: number = 1): Level {
  const levels: Level[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K', 'A'];
  const index = levels.indexOf(current);
  const nextIndex = Math.min(index + increment, levels.length - 1);
  return levels[nextIndex];
}

/**
 * 计算升级
 * 根据闲家得分决定庄家是否升级
 */
export function calculateLevelUp(
  opponentScore: number,
  currentLevel: Level
): { newLevel: Level; jump: number } {
  let jump = 0;

  if (opponentScore < 40) {
    jump = 3; // 大光
  } else if (opponentScore < 80) {
    jump = 2; // 小光
  } else if (opponentScore < 120) {
    jump = 1; // 升一级
  } else if (opponentScore >= 120 && opponentScore < 160) {
    jump = 0; // 不升级
  } else if (opponentScore >= 160 && opponentScore < 200) {
    jump = -1; // 被扣一级（闲家升一级）
  } else {
    jump = -2; // 被扣两级（闲家升两级）
  }

  const levels: Level[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K', 'A'];
  const index = levels.indexOf(currentLevel);
  const newIndex = Math.max(0, Math.min(index + jump, levels.length - 1));

  return {
    newLevel: levels[newIndex],
    jump,
  };
}
