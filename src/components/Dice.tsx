import React from 'react';
import { COLOR_THEMES } from '../constants/board';
import { PlayerColor } from '../types/ludo';

interface DiceProps {
  value: number | null;
  isRolling: boolean;
  canRoll: boolean;
  activeColor: PlayerColor;
  onRoll: () => void;
}

const PIP_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

export const Dice: React.FC<DiceProps> = React.memo(
  ({ value, isRolling, canRoll, activeColor, onRoll }) => {
    const theme = COLOR_THEMES[activeColor];
    const displayValue = value ?? 1;
    const pips = PIP_POSITIONS[displayValue] ?? PIP_POSITIONS[1];

    return (
      <button
        type="button"
        onClick={onRoll}
        disabled={!canRoll || isRolling}
        aria-label={
          canRoll
            ? `Roll dice for ${theme.label}`
            : `Dice value ${displayValue}`
        }
        className={`relative flex items-center justify-center w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 select-none ${
          canRoll && !isRolling
            ? 'cursor-pointer active:scale-95 hover:scale-[1.04]'
            : 'cursor-default opacity-90'
        }`}
        style={{
          background: 'linear-gradient(145deg, #FFFFFF 0%, #DBEAFE 100%)',
          boxShadow: canRoll
            ? `0 0 0 3px ${theme.primary}, 0 8px 20px -4px ${theme.ring}, inset 0 -3px 0 rgba(7,25,49,0.16)`
            : '0 4px 12px rgba(0,0,0,0.35), inset 0 -3px 0 rgba(7,25,49,0.16)',
        }}
      >
        {canRoll && !isRolling && (
          <span
            aria-hidden="true"
            className="absolute -inset-1.5 rounded-[20px] pointer-events-none animate-token-pulse"
            style={{
              border: `2px solid ${theme.primary}`,
            }}
          />
        )}

        <svg
          viewBox="0 0 100 100"
          className={`w-12 h-12 sm:w-13 sm:h-13 ${
            isRolling ? 'animate-dice-tumble' : ''
          }`}
          aria-hidden="true"
        >
          <rect
            x="6"
            y="6"
            width="88"
            height="88"
            rx="18"
            fill="#F8FAFC"
            stroke="#BFDBFE"
            strokeWidth="2"
          />
          {pips.map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={displayValue === 1 ? 11 : 8.5}
              fill={displayValue === 1 ? '#0284C7' : '#0F172A'}
            />
          ))}
        </svg>
      </button>
    );
  }
);

Dice.displayName = 'Dice';
