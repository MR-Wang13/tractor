/**
 * Game Engine - 纯规则引擎入口
 */

// 导出类型
export * from './types';

// 导出核心函数
export { createInitialState, applyEvent, applyEvents, toPublicState } from './state';
export { decideEvents } from './engine';

// 导出工具函数
export { createDoubleDeck, shuffleDeck, dealCards, findCard, findCards } from './deck';
export { getSuitType, getCardWeight, sortHand, calculatePoints } from './trump';
export { detectPattern, isSingleSuitType } from './pattern';
export { validateLead, validateFollow, getTrickWinner } from './rules';
