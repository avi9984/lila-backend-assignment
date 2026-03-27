import { create } from 'zustand';
import { Socket } from '@heroiclabs/nakama-js';

export type Screen = 'nickname' | 'matchmaking' | 'game' | 'result';
export type GameMode = 'classic' | 'timed';
export type CellValue = '' | 'X' | 'O';

export interface PlayerInfo {
  userId: string;
  username: string;
  symbol: 'X' | 'O';
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  wins: number;
  losses: number;
  streak: number;
  score: number;
}

export interface GameResult {
  winner: string | null;
  winnerUsername: string | null;
  draw: boolean;
  scores: { [userId: string]: number };
  reason?: string;
}

interface GameStore {
  // Navigation
  screen: Screen;
  setScreen: (s: Screen) => void;

  // Auth
  myUserId: string;
  myUsername: string;
  setMyUser: (id: string, name: string) => void;

  // Matchmaking
  mode: GameMode;
  setMode: (m: GameMode) => void;
  matchId: string;
  setMatchId: (id: string) => void;

  // Socket
  socket: Socket | null;
  setSocket: (s: Socket | null) => void;

  // Live game state
  board: CellValue[];
  players: PlayerInfo[];
  currentTurn: string;
  timerLeft: number;
  timerTotal: number;
  moveCount: number;
  setGameStart: (board: CellValue[], players: PlayerInfo[], currentTurn: string, mode: GameMode, timerSecs: number) => void;
  applyGameState: (board: CellValue[], currentTurn: string, timerLeft: number, moveCount: number) => void;
  setTimerLeft: (t: number) => void;

  // Result
  result: GameResult | null;
  leaderboard: LeaderboardEntry[];
  setResult: (r: GameResult) => void;
  setLeaderboard: (lb: LeaderboardEntry[]) => void;

  // Reset
  resetGame: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  screen: 'nickname',
  setScreen: (s) => set({ screen: s }),

  myUserId: '',
  myUsername: '',
  setMyUser: (id, name) => set({ myUserId: id, myUsername: name }),

  mode: 'classic',
  setMode: (m) => set({ mode: m }),
  matchId: '',
  setMatchId: (id) => set({ matchId: id }),

  socket: null,
  setSocket: (s) => set({ socket: s }),

  board: ['', '', '', '', '', '', '', '', ''],
  players: [],
  currentTurn: '',
  timerLeft: 0,
  timerTotal: 0,
  moveCount: 0,
  setGameStart: (board, players, currentTurn, _mode, timerSecs) =>
    set({ board, players, currentTurn, timerLeft: timerSecs, timerTotal: timerSecs, moveCount: 0 }),
  applyGameState: (board, currentTurn, timerLeft, moveCount) =>
    set({ board, currentTurn, timerLeft, moveCount }),
  setTimerLeft: (t) => set({ timerLeft: t }),

  result: null,
  leaderboard: [],
  setResult: (r) => set({ result: r }),
  setLeaderboard: (lb) => set({ leaderboard: lb }),

  resetGame: () =>
    set({
      screen: 'nickname',
      board: ['', '', '', '', '', '', '', '', ''],
      players: [],
      currentTurn: '',
      timerLeft: 0,
      timerTotal: 0,
      moveCount: 0,
      result: null,
      matchId: '',
    }),
}));
