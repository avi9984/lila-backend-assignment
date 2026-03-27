// OpCodes sent between server and clients
export const OpCode = {
  GAME_START: 1,   // Server → Client: match is ready, initial state
  MOVE: 2,         // Client → Server: player makes a move
  GAME_STATE: 3,   // Server → Client: board updated after valid move
  GAME_OVER: 4,    // Server → Client: match ended with result
  TIMER_TICK: 5,   // Server → Client: countdown update
} as const;

export type OpCodeValue = typeof OpCode[keyof typeof OpCode];

export type GameMode = 'classic' | 'timed';

export type CellValue = '' | 'X' | 'O';

export interface PlayerInfo {
  userId: string;
  username: string;
  symbol: 'X' | 'O';
}

export interface MatchState {
  board: CellValue[];          // 9 cells, index 0-8
  players: PlayerInfo[];       // exactly 2 when game starts
  currentTurn: string;         // userId of player whose turn it is
  moveCount: number;
  gameStarted: boolean;
  gameOver: boolean;
  winner: string | null;       // userId or null
  draw: boolean;
  mode: GameMode;
  timerLeft: number;           // seconds remaining (30 for timed, 0 for classic)
  timerTotal: number;          // total seconds per turn
  emptySlots: number[];        // presences waiting (before game starts)
  scores: { [userId: string]: number }; // points earned this match
}

// Messages sent to clients
export interface GameStartMsg {
  board: CellValue[];
  currentTurn: string;
  players: { userId: string; username: string; symbol: 'X' | 'O' }[];
  mode: GameMode;
  timerSecs: number;
}

export interface GameStateMsg {
  board: CellValue[];
  currentTurn: string;
  timerLeft: number;
  moveCount: number;
}

export interface GameOverMsg {
  winner: string | null;      // userId
  winnerUsername: string | null;
  draw: boolean;
  board: CellValue[];
  scores: { [userId: string]: number };
  reason?: string;            // 'forfeit' | 'timeout' | 'normal'
}

export interface TimerTickMsg {
  timerLeft: number;
}

export interface MovePayload {
  position: number;           // 0-8
}

// RPC payloads
export interface FindMatchPayload {
  mode?: GameMode;
}

export interface FindMatchResponse {
  matchId?: string;
  ticket?: string;
  mode: GameMode;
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

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
}

// Points awarded per match outcome
export const POINTS = {
  WIN: 200,
  DRAW: 50,
  LOSS: 0,
} as const;

export const LEADERBOARD_ID = 'tictactoe_wins';
export const TURN_TIMER_SECS = 30;
export const TICK_RATE = 1; // 1 tick per second for timer
