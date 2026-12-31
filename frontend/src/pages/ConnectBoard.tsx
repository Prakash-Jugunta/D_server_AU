import { useLayoutEffect, useRef } from "react";
import type { RoomState } from "../services/lobbyApi";
import "./ConnectBoard.css";

function winningCells(board: number[][], seat: number) {
  const cells = new Set<string>();
  if (!seat) return cells;
  for (const [r, row] of board.entries()) {
    for (const [c, value] of row.entries()) {
      if (value !== seat) continue;
      for (const [dy, dx] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const line = [0, 1, 2, 3].map(i => [r + i * dy, c + i * dx]);
        if (line.every(([y, x]) => board[y]?.[x] === seat)) {
          for (const [y, x] of line) cells.add(`${y}-${x}`);
        }
      }
    }
  }
  return cells;
}

export default function ConnectBoard({ room, canPlay, onDrop, onMotion }: {
  room: RoomState;
  canPlay: boolean;
  onDrop: (column: number) => void;
  onMotion: (animation: Animation) => void;
}) {
  const { board, winnerSeat } = room;
  const previous = useRef(board);
  const grid = useRef<HTMLDivElement>(null);
  const wins = winningCells(board, winnerSeat);

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = board;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Animate only a single confirmed move. Initial and resynced positions stay put.
    const changes = board.flatMap((row, r) =>
      row.flatMap((value, c) => value === before[r][c] ? [] : [{ r, c, value }])
    );
    if (changes.length !== 1) return;
    const [{ r, c, value }] = changes;
    if (!value || before[r][c]) return;
    const piece = grid.current?.querySelector<HTMLElement>(`[data-cell="${r}-${c}"] .four-piece`);
    if (!piece) return;
    // One piece wrapper is one row high, including the gap between holes.
    const distance = r + 1;
    const animation = piece.animate([
      { transform: `translateY(-${distance * 100}%)`, offset: 0, easing: "cubic-bezier(.33,0,.67,.33)" },
      { transform: "translateY(0)", offset: .73, easing: "ease-out" },
      { transform: `translateY(-${6 + distance * 2}%)`, offset: .86, easing: "ease-in" },
      { transform: "translateY(0)", offset: 1 },
    ], { duration: 245 * Math.sqrt(distance) });
    onMotion(animation);
  }, [board, onMotion]);

  return (
    <div className="four-board" ref={grid} role="group" aria-label="Connect Four board">
      {board[0].map((top, c) => {
        const contents = board.map(row => ["empty", "red", "gold"][row[c]]);
        return (
          <button key={c} className="four-column" type="button"
            disabled={!canPlay || top !== 0}
            aria-label={`Column ${c + 1}, ${top ? "full" : "drop disc"}, top to bottom: ${contents.join(", ")}`}
            onClick={() => onDrop(c)}>
            {board.map((row, r) => {
              const key = `${r}-${c}`;
              return (
                <span className="four-cell" data-cell={key} key={r}>
                  {row[c] !== 0 && (
                    <span className="four-piece" data-seat={row[c]} data-win={wins.has(key)} />
                  )}
                </span>
              );
            })}
          </button>
        );
      })}
    </div>
  );
}
