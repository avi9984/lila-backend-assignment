import {
  matchInit,
  matchJoinAttempt,
  matchJoin,
  matchLeave,
  matchLoop,
  matchTerminate,
  matchSignal,
} from './tictactoe_match';
import { rpcFindMatch, rpcGetLeaderboard } from './tictactoe_rpc';
import { LEADERBOARD_ID } from './types';

const InitModule: nkruntime.InitModule = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  initializer: nkruntime.Initializer
) {
  // Create leaderboard on startup (idempotent)
  try {
    nk.leaderboardCreate(LEADERBOARD_ID, false, nkruntime.SortOrder.DESCENDING, nkruntime.Operator.INCREMENTAL, null, {});
    logger.info('Leaderboard "%s" ready', LEADERBOARD_ID);
  } catch (e) {
    logger.info('Leaderboard already exists: %v', e);
  }

  // Register RPCs
  initializer.registerRpc('find_match', rpcFindMatch);
  initializer.registerRpc('get_leaderboard', rpcGetLeaderboard);

  // Register match handler
  initializer.registerMatch('tictactoe', {
    matchInit,
    matchJoinAttempt,
    matchJoin,
    matchLeave,
    matchLoop,
    matchTerminate,
    matchSignal,
  });

  logger.info('Tic-Tac-Toe module initialized');
};

// This is the Nakama entry point
// @ts-ignore — nakama runtime expects this global
globalThis.InitModule = InitModule;
