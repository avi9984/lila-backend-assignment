import {
  MatchState,
  OpCode,
  PlayerInfo,
  CellValue,
  GameMode,
  GameStartMsg,
  GameStateMsg,
  GameOverMsg,
  TimerTickMsg,
  MovePayload,
  POINTS,
  LEADERBOARD_ID,
  TURN_TIMER_SECS,
  TICK_RATE,
} from './types';
import { checkWinner, checkDraw, isValidMove, createEmptyBoard } from './game_logic';

function makeInitialState(mode: GameMode): MatchState {
  return {
    board: createEmptyBoard(),
    players: [],
    currentTurn: '',
    moveCount: 0,
    gameStarted: false,
    gameOver: false,
    winner: null,
    draw: false,
    mode,
    timerLeft: mode === 'timed' ? TURN_TIMER_SECS : 0,
    timerTotal: mode === 'timed' ? TURN_TIMER_SECS : 0,
    emptySlots: [],
    scores: {},
  };
}

function encodeMsg(msg: object): string {
  return JSON.stringify(msg);
}

export const matchInit: nkruntime.MatchInitFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  params: { [key: string]: string }
): { state: MatchState; tickRate: number; label: string } {
  const mode: GameMode = (params['mode'] as GameMode) || 'classic';
  logger.info('Match init, mode: %s', mode);
  return {
    state: makeInitialState(mode),
    tickRate: TICK_RATE,
    label: JSON.stringify({ mode, open: true }),
  };
};

export const matchJoinAttempt: nkruntime.MatchJoinAttemptFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: nkruntime.MatchState,
  presence: nkruntime.Presence,
  metadata: { [key: string]: any }
): { state: nkruntime.MatchState; accept: boolean; rejectMessage?: string } {
  const s = state as MatchState;
  if (s.gameOver) {
    return { state, accept: false, rejectMessage: 'Match already over' };
  }
  if (s.players.length >= 2) {
    return { state, accept: false, rejectMessage: 'Match is full' };
  }
  return { state, accept: true };
};

export const matchJoin: nkruntime.MatchJoinFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: nkruntime.MatchState,
  presences: nkruntime.Presence[]
): { state: nkruntime.MatchState } | null {
  const s = state as MatchState;

  for (const presence of presences) {
    if (s.players.length < 2) {
      const symbol: 'X' | 'O' = s.players.length === 0 ? 'X' : 'O';
      s.players.push({
        userId: presence.userId,
        username: presence.username,
        symbol,
      });
      s.scores[presence.userId] = 0;
      logger.info('Player joined: %s (%s)', presence.username, symbol);
    }
  }

  if (s.players.length === 2 && !s.gameStarted) {
    s.gameStarted = true;
    // Randomly pick first player
    const firstIdx = Math.floor(Math.random() * 2);
    s.currentTurn = s.players[firstIdx].userId;
    s.timerLeft = s.timerTotal;

    // Update label to closed
    dispatcher.matchLabelUpdate(JSON.stringify({ mode: s.mode, open: false }));

    const msg: GameStartMsg = {
      board: s.board,
      currentTurn: s.currentTurn,
      players: s.players.map(p => ({
        userId: p.userId,
        username: p.username,
        symbol: p.symbol,
      })),
      mode: s.mode,
      timerSecs: s.timerTotal,
    };
    dispatcher.broadcastMessage(OpCode.GAME_START, encodeMsg(msg));
    logger.info('Game started! First turn: %s', s.currentTurn);
  }

  return { state: s };
};

export const matchLeave: nkruntime.MatchLeaveFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: nkruntime.MatchState,
  presences: nkruntime.Presence[]
): { state: nkruntime.MatchState } | null {
  const s = state as MatchState;
  if (s.gameOver || !s.gameStarted) return { state: s };

  for (const presence of presences) {
    // Find the remaining player → they win by forfeit
    const winner = s.players.find(p => p.userId !== presence.userId);
    if (winner) {
      s.gameOver = true;
      s.winner = winner.userId;
      s.scores[winner.userId] = POINTS.WIN;
      const loser = presence.userId;
      s.scores[loser] = s.scores[loser] || POINTS.LOSS;

      _updateLeaderboard(nk, logger, winner.userId, winner.username, true, false);
      _updateLeaderboard(nk, logger, loser, presence.username, false, false);

      const msg: GameOverMsg = {
        winner: winner.userId,
        winnerUsername: winner.username,
        draw: false,
        board: s.board,
        scores: s.scores,
        reason: 'forfeit',
      };
      dispatcher.broadcastMessage(OpCode.GAME_OVER, encodeMsg(msg));
      logger.info('Player %s forfeited. Winner: %s', presence.username, winner.username);
    }
  }
  return { state: s };
};

export const matchLoop: nkruntime.MatchLoopFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: nkruntime.MatchState,
  messages: nkruntime.MatchMessage[]
): { state: nkruntime.MatchState } | null {
  const s = state as MatchState;

  if (s.gameOver) return null; // terminate match

  // Process incoming move messages
  for (const msg of messages) {
    if (msg.opCode !== OpCode.MOVE) continue;
    if (!s.gameStarted) continue;
    if (msg.sender.userId !== s.currentTurn) {
      logger.warn('Move from wrong player: %s', msg.sender.username);
      continue;
    }

    let payload: MovePayload;
    try {
      payload = JSON.parse(nk.binaryToString(msg.data)) as MovePayload;
    } catch (e) {
      logger.warn('Invalid move payload from %s', msg.sender.username);
      continue;
    }

    const pos = payload.position;
    if (!isValidMove(s.board, pos)) {
      logger.warn('Invalid move position %d from %s', pos, msg.sender.username);
      continue;
    }

    // Apply the move
    const currentPlayer = s.players.find(p => p.userId === s.currentTurn)!;
    s.board[pos] = currentPlayer.symbol;
    s.moveCount++;
    logger.info('Move: %s placed %s at %d', currentPlayer.username, currentPlayer.symbol, pos);

    // Check win/draw
    const winSymbol = checkWinner(s.board);
    const isDraw = !winSymbol && checkDraw(s.board);

    if (winSymbol || isDraw) {
      s.gameOver = true;
      s.draw = isDraw;

      if (winSymbol) {
        const winPlayer = s.players.find(p => p.symbol === winSymbol)!;
        const losePlayer = s.players.find(p => p.symbol !== winSymbol)!;
        s.winner = winPlayer.userId;
        s.scores[winPlayer.userId] = POINTS.WIN;
        s.scores[losePlayer.userId] = POINTS.LOSS;
        _updateLeaderboard(nk, logger, winPlayer.userId, winPlayer.username, true, false);
        _updateLeaderboard(nk, logger, losePlayer.userId, losePlayer.username, false, false);
      } else {
        // draw
        s.players.forEach(p => {
          s.scores[p.userId] = POINTS.DRAW;
          _updateLeaderboard(nk, logger, p.userId, p.username, false, true);
        });
      }

      const overMsg: GameOverMsg = {
        winner: s.winner,
        winnerUsername: s.winner ? (s.players.find(p => p.userId === s.winner)?.username || null) : null,
        draw: s.draw,
        board: s.board,
        scores: s.scores,
        reason: 'normal',
      };
      dispatcher.broadcastMessage(OpCode.GAME_OVER, encodeMsg(overMsg));
      return null;
    }

    // Switch turn and reset timer
    const otherPlayer = s.players.find(p => p.userId !== s.currentTurn)!;
    s.currentTurn = otherPlayer.userId;
    s.timerLeft = s.timerTotal;

    const stateMsg: GameStateMsg = {
      board: s.board,
      currentTurn: s.currentTurn,
      timerLeft: s.timerLeft,
      moveCount: s.moveCount,
    };
    dispatcher.broadcastMessage(OpCode.GAME_STATE, encodeMsg(stateMsg));
  }

  // Countdown timer (only in timed mode and when game is active)
  if (s.mode === 'timed' && s.gameStarted && !s.gameOver) {
    s.timerLeft = Math.max(0, s.timerLeft - 1);

    const tickMsg: TimerTickMsg = { timerLeft: s.timerLeft };
    dispatcher.broadcastMessage(OpCode.TIMER_TICK, encodeMsg(tickMsg));

    if (s.timerLeft === 0) {
      // Current player timed out → they forfeit
      const timedOutPlayer = s.players.find(p => p.userId === s.currentTurn)!;
      const winner = s.players.find(p => p.userId !== s.currentTurn)!;

      s.gameOver = true;
      s.winner = winner.userId;
      s.scores[winner.userId] = POINTS.WIN;
      s.scores[timedOutPlayer.userId] = POINTS.LOSS;

      _updateLeaderboard(nk, logger, winner.userId, winner.username, true, false);
      _updateLeaderboard(nk, logger, timedOutPlayer.userId, timedOutPlayer.username, false, false);

      const overMsg: GameOverMsg = {
        winner: winner.userId,
        winnerUsername: winner.username,
        draw: false,
        board: s.board,
        scores: s.scores,
        reason: 'timeout',
      };
      dispatcher.broadcastMessage(OpCode.GAME_OVER, encodeMsg(overMsg));
      logger.info('Timeout! %s loses. Winner: %s', timedOutPlayer.username, winner.username);
      return null;
    }
  }

  return { state: s };
};

export const matchTerminate: nkruntime.MatchTerminateFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: nkruntime.MatchState,
  graceSeconds: number
): { state: nkruntime.MatchState } | null {
  logger.info('Match terminated');
  return null;
};

export const matchSignal: nkruntime.MatchSignalFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: nkruntime.MatchState
): { state: nkruntime.MatchState; data?: string } | null {
  return { state };
};

// ── Leaderboard helper ────────────────────────────────────────────────────────
function _updateLeaderboard(
  nk: nkruntime.Nakama,
  logger: nkruntime.Logger,
  userId: string,
  username: string,
  won: boolean,
  draw: boolean
) {
  try {
    // Write a record: score is cumulative wins; subscore is losses
    const score = won ? POINTS.WIN : draw ? POINTS.DRAW : POINTS.LOSS;
    nk.leaderboardRecordWrite(LEADERBOARD_ID, userId, username, score, undefined, undefined);
    logger.info('Leaderboard updated for %s: won=%s draw=%s', username, won, draw);
  } catch (e) {
    logger.error('Failed to update leaderboard for %s: %v', username, e);
  }
}
