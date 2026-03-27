import React, { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { findMatch, disconnectSocket } from '../nakama/client';

export function MatchmakingScreen() {
  const { socket, matchId, setMatchId, mode, setScreen, resetGame, myUsername } = useGameStore();
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const joinMatch = async () => {
      try {
        const id = await findMatch(mode);
        if (cancelled) return;
        setMatchId(id);
        // Join the match via socket
        if (socket) {
          await socket.joinMatch(id);
        }
        // Navigation to 'game' will happen via socketHandlers when GAME_START arrives
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Matchmaking failed';
        if (!cancelled) setError(msg);
      }
    };

    joinMatch();

    const timer = setInterval(() => {
      if (!cancelled) setElapsed(prev => prev + 1);
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const handleCancel = async () => {
    if (socket && matchId) {
      await socket.leaveMatch(matchId);
    }
    await disconnectSocket();
    resetGame();
  };

  return (
    <div className="card text-center">
      <div className="spinner" />

      <h2 style={{ marginBottom: '8px' }}>Finding a random player…</h2>
      <p className="text-muted" style={{ marginBottom: '4px' }}>
        Mode: <span className="text-accent">{mode === 'timed' ? '⏱ Timed (30s)' : '🎯 Classic'}</span>
      </p>
      <p className="text-muted" style={{ marginBottom: '20px' }}>
        It usually takes {elapsed} second{elapsed !== 1 ? 's' : ''}.
      </p>

      {error && <div className="error-banner mb-16">{error}</div>}

      <button
        id="cancel-matchmaking-btn"
        className="btn btn-secondary"
        onClick={handleCancel}
      >
        Cancel
      </button>
    </div>
  );
}
