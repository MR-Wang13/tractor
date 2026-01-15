/**
 * 游戏状态管理
 */

import { create } from 'zustand';
import type { PublicState, Move } from '@tractor/protocol';
import { wsClient } from '@/lib/websocket';

export type MessageType = 'error' | 'success' | 'info' | 'warning';

export interface Message {
  type: MessageType;
  content: string;
}

interface GameStore {
  roomId: string | null;
  playerId: string | null;
  playerName: string | null;
  state: PublicState | null;
  connected: boolean;
  error: string | null;
  message: Message | null;
  selectedCards: Set<string>;

  // Actions
  setRoomId: (roomId: string) => void;
  setPlayerId: (playerId: string) => void;
  setPlayerName: (name: string) => void;
  setState: (state: PublicState) => void;
  setConnected: (connected: boolean) => void;
  setError: (error: string | null) => void;
  setMessage: (message: Message | null) => void;
  showMessage: (content: string, type?: MessageType) => void;
  toggleCardSelection: (cardId: string) => void;
  clearSelection: () => void;
  sendMove: (move: Move) => void;
  reset: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  roomId: null,
  playerId: null,
  playerName: null,
  state: null,
  connected: false,
  error: null,
  message: null,
  selectedCards: new Set(),

  setRoomId: (roomId) => set({ roomId }),
  setPlayerId: (playerId) => set({ playerId }),
  setPlayerName: (name) => set({ playerName: name }),
  setState: (state) => set({ state, error: null, message: null }),
  setConnected: (connected) => set({ connected }),
  setError: (error) => set({ error }),
  setMessage: (message) => set({ message }),
  showMessage: (content, type = 'info') => set({ message: { type, content } }),

  toggleCardSelection: (cardId) => {
    const { selectedCards } = get();
    const newSelection = new Set(selectedCards);
    
    if (newSelection.has(cardId)) {
      newSelection.delete(cardId);
    } else {
      newSelection.add(cardId);
    }
    
    set({ selectedCards: newSelection });
  },

  clearSelection: () => set({ selectedCards: new Set() }),

  sendMove: (move) => {
    const { roomId, state } = get();
    if (!roomId || !state) return;

    wsClient.send({
      type: 'MOVE',
      roomId,
      move,
      clientVersion: state.version,
    });
  },

  reset: () => set({
    roomId: null,
    playerId: null,
    playerName: null,
    state: null,
    connected: false,
    error: null,
    message: null,
    selectedCards: new Set(),
  }),
}));
