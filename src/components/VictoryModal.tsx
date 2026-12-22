import React from 'react';
import { RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react';
import { COLOR_THEMES } from '../constants/board';
import { PlayerColor, PlayerConfig } from '../types/ludo';

interface VictoryModalProps {
  winnerColor: PlayerColor;
  players: PlayerConfig[];
  turnCount: number;
  onPlayAgain: () => void;
  onChangeMode: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  winnerColor,
  players,
  turnCount,
  onPlayAgain,
  onChangeMode,
}) => {
  const winner = players.find((p) => p.color === winnerColor);
  const theme = COLOR_THEMES[winnerColor];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-heading"
    >
      <div className="relative w-full max-w-sm rounded-3xl bg-[#0D1C30] border border-sky-200/20 p-6 text-center shadow-2xl animate-pop-in overflow-hidden">
        {/* Subtle celebratory winter confetti shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden"
        >
          {[
            { left: '12%', color: '#7E4121', delay: '0ms' },
            { left: '30%', color: '#0F766E', delay: '180ms' },
            { left: '52%', color: '#C8962E', delay: '90ms' },
            { left: '72%', color: '#0284C7', delay: '240ms' },
            { left: '88%', color: '#7DD3FC', delay: '120ms' },
          ].map((piece, i) => (
            <span
              key={i}
              className="absolute top-0 w-2.5 h-2.5 rounded-xs"
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animation: `confetti-float 2.2s ease-out ${piece.delay} infinite`,
              }}
            />
          ))}
        </div>

        <div
          className="relative mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg"
          style={{
            backgroundColor: theme.primary,
            color: theme.text,
            boxShadow: `0 10px 25px -5px ${theme.ring}`,
          }}
        >
          <Trophy className="w-8 h-8" aria-hidden="true" />
        </div>

        <h2
          id="victory-heading"
          className="font-display text-2xl font-extrabold text-white"
        >
          {winner?.name ?? theme.label} Wins!
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          All 4 tokens safely reached home
        </p>

        {/* Compact Match Stats */}
        <div className="mt-5 py-3 px-4 rounded-2xl bg-[#081322]/80 border border-sky-200/15 flex items-center justify-around text-center">
          <div>
            <div className="text-xs text-slate-400">Turns</div>
            <div className="text-base font-bold text-white tabular-nums mt-0.5">
              {turnCount}
            </div>
          </div>
          <div className="w-px h-8 bg-sky-200/15" aria-hidden="true" />
          <div>
            <div className="text-xs text-slate-400">Winner Captures</div>
            <div className="text-base font-bold text-white tabular-nums mt-0.5">
              {winner?.captures ?? 0}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-sky-300 hover:bg-sky-200 active:scale-[0.99] text-slate-950 font-display font-bold text-sm sm:text-base transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onChangeMode}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#142A45] hover:bg-[#1B3759] text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            Change Mode
          </button>
        </div>
      </div>
    </div>
  );
};
