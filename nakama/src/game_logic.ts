import { CellValue } from './types';

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],             // diagonals
];

/**
 * Returns the symbol that has won ('X' or 'O'), or null if no winner yet.
 */
export function checkWinner(board: CellValue[]): CellValue | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

/**
 * Returns true if all 9 cells are filled (implies draw when no winner).
 */
export function checkDraw(board: CellValue[]): boolean {
  return board.every(cell => cell !== '');
}

/**
 * Returns true if the position is valid (0-8) and the cell is empty.
 */
export function isValidMove(board: CellValue[], position: number): boolean {
  if (position < 0 || position > 8) return false;
  if (board[position] !== '') return false;
  return true;
}

/**
 * Returns a fresh empty board.
 */
export function createEmptyBoard(): CellValue[] {
  return ['', '', '', '', '', '', '', '', ''];
}
