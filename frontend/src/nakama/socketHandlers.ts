import { Socket } from '@heroiclabs/nakama-js';
import { useGameStore } from '../store/gameStore';
import { PlayerInfo, CellValue } from '../store/gameStore';

const OP_GAME_START = 1;
const OP_GAME_STATE = 3;
const OP_GAME_OVER  = 4;
const OP_TIMER_TICK = 5;

/**
 * Wires up all socket event listeners for a connected socket.
 * Safe to call multiple times — previous listeners are replaced.
 */
export function setupSocketListeners(socket: Socket) {
  socket.onmatchdata = (matchData) => {
    const raw = new TextDecoder().decode(matchData.data);
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(raw);
    } catch {
      console.error('[socket] Failed to parse match data', raw);
      return;
    }

    const store = useGameStore.getState();

    switch (matchData.op_code) {
      case OP_GAME_START: {
        const {
          board,
          players,
          currentTurn,
          mode,
          timerSecs,
        } = payload as {
          board: CellValue[];
          players: PlayerInfo[];
          currentTurn: string;
          mode: 'classic' | 'timed';
          timerSecs: number;
        };
        store.setGameStart(board, players, currentTurn, mode, timerSecs);
        store.setScreen('game');
        console.log('[socket] GAME_START received', { players, currentTurn, mode });
        break;
      }

      case OP_GAME_STATE: {
        const { board, currentTurn, timerLeft, moveCount } = payload as {
          board: CellValue[];
          currentTurn: string;
          timerLeft: number;
          moveCount: number;
        };
        store.applyGameState(board, currentTurn, timerLeft, moveCount);
        break;
      }

      case OP_GAME_OVER: {
        const { winner, winnerUsername, draw, board, scores, reason } = payload as {
          winner: string | null;
          winnerUsername: string | null;
          draw: boolean;
          board: CellValue[];
          scores: { [id: string]: number };
          reason?: string;
        };
        // Update board to final state
        store.applyGameState(board, '', 0, store.moveCount);
        store.setResult({ winner, winnerUsername, draw, scores, reason });
        store.setScreen('result');
        console.log('[socket] GAME_OVER', { winner, draw, reason });
        break;
      }

      case OP_TIMER_TICK: {
        const { timerLeft } = payload as { timerLeft: number };
        store.setTimerLeft(timerLeft);
        break;
      }

      default:
        console.warn('[socket] Unknown opcode:', matchData.op_code);
    }
  };

  socket.ondisconnect = (evt) => {
    console.warn('[socket] Disconnected', evt);
  };

  socket.onerror = (evt) => {
    console.error('[socket] Error', evt);
  };
}
