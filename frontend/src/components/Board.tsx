import React from 'react';
import { useGameStore } from '../store/gameStore';
import { CellValue } from '../store/gameStore';

interface BoardProps {
  board: CellValue[];
  onCellClick: (index: number) => void;
  disabled?: boolean;
}

export function Board({ board, onCellClick, disabled = false }: BoardProps) {
  return (
    <div className="board" role="grid" aria-label="Tic-Tac-Toe board">
      {board.map((cell, index) => (
        <Cell
          key={index}
          index={index}
          value={cell}
          onClick={() => onCellClick(index)}
          disabled={disabled || cell !== ''}
        />
      ))}
    </div>
  );
}

interface CellProps {
  index: number;
  value: CellValue;
  onClick: () => void;
  disabled: boolean;
}

function Cell({ index, value, onClick, disabled }: CellProps) {
  const classes = [
    'cell',
    value ? 'filled' : '',
    disabled ? 'disabled' : '',
  ].filter(Boolean).join(' ');

  return (
    <button
      id={`cell-${index}`}
      className={classes}
      onClick={onClick}
      disabled={disabled}
      aria-label={`Cell ${index + 1}: ${value || 'empty'}`}
    >
      {value === 'X' && <XIcon />}
      {value === 'O' && <OIcon />}
    </button>
  );
}

function XIcon() {
  return (
    <svg
      className="cell-x"
      width="48" height="48" viewBox="0 0 48 48"
      fill="none" xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <line x1="10" y1="10" x2="38" y2="38" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
      <line x1="38" y1="10" x2="10" y2="38" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function OIcon() {
  return (
    <svg
      className="cell-o"
      width="48" height="48" viewBox="0 0 48 48"
      fill="none" xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="14" stroke="#00d4aa" strokeWidth="5" />
    </svg>
  );
}
