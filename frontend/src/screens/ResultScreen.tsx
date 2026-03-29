import React, { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { fetchLeaderboard, findMatch, getSocket } from '../nakama/client';

export function ResultScreen() {
  const {
    result, leaderboard, setLeaderboard,
    myUserId, players, mode, matchId,
    setScreen, setMatchId, board,
  } = useGameStore();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const lb = await fetchLeaderboard();
        setLeaderboard((lb.entries || []) as import('../store/gameStore').LeaderboardEntry[]);
      } catch (_) {
        // non-fatal
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const isWinner = result?.winner === myUserId;
  const isDraw = result?.draw;
  const myPoints = result?.scores?.[myUserId] ?? 0;

  const handlePlayAgain = async () => {
    const socket = getSocket();
    if (socket && matchId) {
      await socket.leaveMatch(matchId);
    }
    setScreen('matchmaking');
  };

  return (
    <div className="card result-card">
      {/* Result banner */}
      <div className="winner-icon">
        {isDraw ? '🤝' : isWinner ? '✕' : '○'}
      </div>
      <div className="winner-text">
        {isDraw
          ? "It's a Draw!"
          : isWinner
          ? <><span style={{ color: 'var(--accent)' }}>WINNER!</span><span className="pts">+{myPoints} pts</span></>
          : <>Better luck next time<span className="pts">+{myPoints} pts</span></>
        }
      </div>
      {result?.reason === 'forfeit' && (
        <p className="result-sub">Opponent disconnected</p>
      )}
      {result?.reason === 'timeout' && (
        <p className="result-sub">
          {isWinner ? 'Opponent ran out of time!' : 'You ran out of time!'}
        </p>
      )}

      {/* Mini board preview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '4px',
          margin: '16px 0',
          opacity: 0.7,
        }}
      >
        {board.map((cell, i) => (
          <div
            key={i}
            style={{
              aspectRatio: '1',
              background: 'var(--bg-secondary)',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              fontWeight: 800,
              color: cell === 'X' ? 'var(--x-color)' : cell === 'O' ? 'var(--o-color)' : 'transparent',
            }}
          >
            {cell || '·'}
          </div>
        ))}
      </div>

      {/* Leaderboard */}
      <div className="leaderboard">
        <div className="lb-header">
          🏆 Leaderboard
        </div>
        <div className="lb-colspan">
          <span>#</span>
          <span>Player</span>
          <span>W/L/D</span>
          <span>Score</span>
        </div>
        {loading ? (
          <p className="text-muted text-center mt-8">Loading…</p>
        ) : leaderboard.length === 0 ? (
          <p className="text-muted text-center mt-8">No data yet</p>
        ) : (
          leaderboard.slice(0, 5).map((entry) => {
            const me = players.find(p => p.userId === entry.userId);
            const isMe = entry.userId === myUserId;
            const opp = players.find(p => p.userId !== myUserId && p.userId === entry.userId);
            const label = isMe ? `${entry.username} (you)` : opp ? `${entry.username} (opp)` : entry.username;
            return (
              <div key={entry.userId} className={`lb-row${isMe ? ' you' : ''}`}>
                <span className="lb-rank">{entry.rank}</span>
                <span className="lb-name">{label}</span>
                <span className="lb-stat">
                  <span className="lb-wins">{entry.wins}</span>/{entry.losses}/{entry.score > 0 && entry.wins === 0 && entry.losses === 0 ? Math.floor(entry.score / 50) : 0}
                </span>
                <span className="lb-score lb-stat">{entry.score}</span>
              </div>
            );
          })
        )}
      </div>

      <button
        id="play-again-btn"
        className="btn btn-secondary w-full"
        onClick={handlePlayAgain}
      >
        Play Again
      </button>
    </div>
  );
}
