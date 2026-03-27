import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { authenticate, connectSocket, getSocket } from '../nakama/client';
import { setupSocketListeners } from '../nakama/socketHandlers';

export function NicknameScreen() {
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setScreen, setMyUser, setSocket, mode, setMode } = useGameStore();

  const handleContinue = async () => {
    const name = nickname.trim();
    if (!name) { setError('Please enter a nickname'); return; }
    if (name.length < 2) { setError('Nickname must be at least 2 characters'); return; }
    if (name.length > 16) { setError('Nickname must be 16 characters or less'); return; }

    setLoading(true);
    setError('');
    try {
      const session = await authenticate(name);
      setMyUser(session.user_id!, name);

      let socket = getSocket();
      if (!socket) {
        socket = await connectSocket(session);
      }
      setSocket(socket);
      setupSocketListeners(socket);

      setScreen('matchmaking');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Connection failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="title">
        Who are you?
        <button className="close-btn" aria-label="close">✕</button>
      </div>

      {/* Mode selector */}
      <div className="mode-toggle">
        <button
          id="mode-classic"
          className={`mode-btn${mode === 'classic' ? ' active' : ''}`}
          onClick={() => setMode('classic')}
        >
          🎯 Classic
        </button>
        <button
          id="mode-timed"
          className={`mode-btn${mode === 'timed' ? ' active' : ''}`}
          onClick={() => setMode('timed')}
        >
          ⏱ Timed (30s)
        </button>
      </div>

      <input
        id="nickname-input"
        className="input"
        type="text"
        placeholder="Nickname"
        value={nickname}
        maxLength={16}
        onChange={(e) => setNickname(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleContinue()}
        autoFocus
      />
      {error && <div className="error-banner">{error}</div>}

      <div className="mt-16" style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          id="continue-btn"
          className="btn btn-primary"
          onClick={handleContinue}
          disabled={loading || !nickname.trim()}
        >
          {loading ? 'Connecting…' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
