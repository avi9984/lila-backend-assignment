import React from 'react';
import { useGameStore } from '../store/gameStore';
import { Board } from '../components/Board';
import { Timer } from '../components/Timer';
import { getSocket } from '../nakama/client';

const OP_MOVE = 2;

export function GameScreen() {
  const {
    board, players, currentTurn, timerLeft, timerTotal,
    myUserId, matchId, mode, setScreen,
  } = useGameStore();

  const me = players.find(p => p.userId === myUserId);
  const opp = players.find(p => p.userId !== myUserId);
  const isMyTurn = currentTurn === myUserId;

  const handleCellClick = (index: number) => {
    if (!isMyTurn) return;
    if (board[index] !== '') return;

    const socket = getSocket();
    if (!socket || !matchId) return;

    const payload = JSON.stringify({ position: index });
    const encodedData = new TextEncoder().encode(payload);
    socket.sendMatchState(matchId, OP_MOVE, encodedData);
  };

  const handleLeave = async () => {
    const socket = getSocket();
    if (socket && matchId) {
      await socket.leaveMatch(matchId);
    }
    setScreen('nickname');
  };

  return (
    <div className="card game-card">
      {/* Players header */}
      <div className="players-header">
        <div className="player-col">
          <div className={`player-symbol ${me?.symbol === 'X' ? 'symbol-x' : 'symbol-o'}`}>
            {me?.symbol}
          </div>
          <div className="player-name">{me?.username || '—'}</div>
          <div className="player-label">(you)</div>
        </div>

        <div className="turn-indicator">
          {isMyTurn ? (
            <>
              <div className="turn-dot" />
              Turn
            </>
          ) : (
            <>Turn</>
          )}
        </div>

        <div className="player-col">
          <div className={`player-symbol ${opp?.symbol === 'X' ? 'symbol-x' : 'symbol-o'}`}>
            {opp?.symbol}
          </div>
          <div className="player-name">{opp?.username || 'Waiting…'}</div>
          <div className="player-label">(opp)</div>
        </div>
      </div>

      {/* Timer (timed mode only) */}
      {mode === 'timed' && (
        <Timer current={timerLeft} total={timerTotal} />
      )}

      {/* Board */}
      <Board
        board={board}
        onCellClick={handleCellClick}
        disabled={!isMyTurn}
      />

      {/* Status */}
      <p
        className="text-center text-muted"
        style={{ marginBottom: '16px', fontSize: '0.85rem' }}
      >
        {isMyTurn ? '✋ Your turn — click a cell' : `Waiting for ${opp?.username || 'opponent'}…`}
      </p>

      <button
        id="leave-match-btn"
        className="btn btn-ghost w-full"
        onClick={handleLeave}
      >
        Forfeit &amp; Leave
      </button>
    </div>
  );
}
