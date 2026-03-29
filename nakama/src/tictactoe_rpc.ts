import {
  FindMatchPayload,
  FindMatchResponse,
  LeaderboardResponse,
  LeaderboardEntry,
  LEADERBOARD_ID,
  GameMode,
} from './types';

/**
 * RPC: find_match
 * Queues the player into the matchmaker for the requested game mode.
 * Returns a matchmaker ticket.
 */
export function rpcFindMatch(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  let req: FindMatchPayload = {};
  if (payload) {
    try {
      req = JSON.parse(payload) as FindMatchPayload;
    } catch (e) {
      throw new Error('Invalid payload');
    }
  }
  const mode: GameMode = req.mode === 'timed' ? 'timed' : 'classic';

  // Try to find an existing open match first
  const matches = nk.matchList(10, true, JSON.stringify({ mode, open: true }), 0, 1, '*');
  if (matches.length > 0) {
    const match = matches[0];
    const resp: FindMatchResponse = { matchId: match.matchId, mode };
    logger.info('Found existing %s match: %s', mode, match.matchId);
    return JSON.stringify(resp);
  }

  // Create a new match
  const params: { [key: string]: string } = { mode };
  const matchId = nk.matchCreate('tictactoe', params);
  const resp: FindMatchResponse = { matchId, mode };
  logger.info('Created new %s match: %s', mode, matchId);
  return JSON.stringify(resp);
}

/**
 * RPC: get_leaderboard
 * Returns the top 10 players from the wins leaderboard.
 */
export function rpcGetLeaderboard(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  // Ensure leaderboard exists (best-score ascending = lowest first, so use DESCENDING operator 1)
  // Nakama leaderboard operator 0=BEST, 1=SET, 2=INCR, 3=DECR
  // We use INCR (2) so wins accumulate
  try {
    nk.leaderboardCreate(LEADERBOARD_ID, false, nkruntime.SortOrder.DESCENDING, nkruntime.Operator.INCREMENTAL, null, {});
  } catch (_) {
    // Already exists — that's fine
  }

  const records = nk.leaderboardRecordsList(LEADERBOARD_ID, [], 10, undefined, 0);
  const entries: LeaderboardEntry[] = (records.records || []).map((r, i) => {
    const meta = r.metadata as { losses?: number; streak?: number } | undefined;
    return {
      rank: r.rank || i + 1,
      userId: r.ownerId,
      username: r.username || r.ownerId,
      wins: Math.floor((r.score || 0) / 200),   // each win = 200pts
      losses: meta?.losses || 0,
      streak: meta?.streak || 0,
      score: r.score || 0,
    };
  });

  const resp: LeaderboardResponse = { entries };
  return JSON.stringify(resp);
}
