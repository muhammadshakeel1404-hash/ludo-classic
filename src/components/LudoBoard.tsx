import React, { useMemo } from 'react';
import {
  COLOR_THEMES,
  HOME_STRETCH,
  MAIN_TRACK,
  PLAYER_START_INDEX,
  STAR_ONLY_INDICES,
  YARD_SLOTS,
} from '../constants/board';
import { PersistedGameState, PlayerColor } from '../types/ludo';
import { computeTokenLayouts } from '../utils/ludoEngine';

interface LudoBoardProps {
  gameState: PersistedGameState;
  validTokenIds: Set<string>;
  canSelectToken: boolean;
  onSelectToken: (tokenId: string) => void;
}

const STAR_PATH =
  'M12 2.4l2.76 5.59 6.17.9-4.46 4.35 1.05 6.15L12 16.48l-5.52 2.91 1.05-6.15L3.07 8.89l6.17-.9L12 2.4z';

export const LudoBoard: React.FC<LudoBoardProps> = React.memo(
  ({ gameState, validTokenIds, canSelectToken, onSelectToken }) => {
    const activeColorSet = useMemo(
      () => new Set(gameState.players.map((p) => p.color)),
      [gameState.players]
    );

    const tokenLayouts = useMemo(
      () => computeTokenLayouts(gameState, validTokenIds),
      [gameState, validTokenIds]
    );

    const activePlayerColor =
      gameState.players[gameState.currentTurnIndex]?.color;

    const getCellBg = (row: number, col: number): string => {
      // Check start squares
      if (row === 6 && col === 1) return COLOR_THEMES.red.primary;
      if (row === 1 && col === 8) return COLOR_THEMES.green.primary;
      if (row === 8 && col === 13) return COLOR_THEMES.yellow.primary;
      if (row === 13 && col === 6) return COLOR_THEMES.blue.primary;

      // Check home stretches
      for (const color of ['red', 'green', 'yellow', 'blue'] as PlayerColor[]) {
        if (HOME_STRETCH[color].some((c) => c.row === row && c.col === col)) {
          return COLOR_THEMES[color].primary;
        }
      }

      // Star safe squares get subtle icy tint
      const trackIdx = MAIN_TRACK.findIndex((c) => c.row === row && c.col === col);
      if (trackIdx !== -1 && STAR_ONLY_INDICES.has(trackIdx)) {
        return '#E0F2FE';
      }

      return '#F4F8FC';
    };

    const getCellSpecialMarker = (
      row: number,
      col: number
    ): { type: 'start' | 'star'; color?: PlayerColor } | null => {
      if (row === 6 && col === 1) return { type: 'start', color: 'red' };
      if (row === 1 && col === 8) return { type: 'start', color: 'green' };
      if (row === 8 && col === 13) return { type: 'start', color: 'yellow' };
      if (row === 13 && col === 6) return { type: 'start', color: 'blue' };

      const trackIdx = MAIN_TRACK.findIndex((c) => c.row === row && c.col === col);
      if (trackIdx !== -1 && STAR_ONLY_INDICES.has(trackIdx)) {
        return { type: 'star' };
      }
      return null;
    };

    // Build all 52 track cells + 20 home stretch cells via SVG for razor-sharp mobile rendering
    const trackAndStretchCells = useMemo(() => {
      const cells: {
        row: number;
        col: number;
        bg: string;
        marker: { type: 'start' | 'star'; color?: PlayerColor } | null;
      }[] = [];

      for (const coord of MAIN_TRACK) {
        cells.push({
          row: coord.row,
          col: coord.col,
          bg: getCellBg(coord.row, coord.col),
          marker: getCellSpecialMarker(coord.row, coord.col),
        });
      }

      for (const color of ['red', 'green', 'yellow', 'blue'] as PlayerColor[]) {
        for (const coord of HOME_STRETCH[color]) {
          cells.push({
            row: coord.row,
            col: coord.col,
            bg: COLOR_THEMES[color].primary,
            marker: null,
          });
        }
      }
      return cells;
    }, []);

    const renderYard = (
      color: PlayerColor,
      x: number,
      y: number
    ) => {
      const theme = COLOR_THEMES[color];
      const isParticipating = activeColorSet.has(color);
      const isTurn = activePlayerColor === color;

      return (
        <g key={`yard-${color}`} opacity={isParticipating ? 1 : 0.42}>
          <rect
            x={x}
            y={y}
            width={6}
            height={6}
            fill={theme.primary}
            stroke="#0F172A"
            strokeWidth="0.06"
          />
          {/* Inner snow-white yard court */}
          <rect
            x={x + 0.85}
            y={y + 0.85}
            width={4.3}
            height={4.3}
            rx={0.55}
            fill="#F4F8FC"
            stroke={isTurn ? '#FFFFFF' : 'rgba(15,23,42,0.16)'}
            strokeWidth={isTurn ? '0.12' : '0.05'}
          />
          {/* 4 Base token circles */}
          {YARD_SLOTS[color].map((slot, idx) => (
            <circle
              key={`pad-${color}-${idx}`}
              cx={slot.x}
              cy={slot.y}
              r={0.62}
              fill={theme.light}
              stroke={theme.primary}
              strokeWidth="0.09"
            />
          ))}
        </g>
      );
    };

    return (
      <div
        className="relative aspect-square rounded-2xl p-1.5 sm:p-2 bg-[#10233B] shadow-[0_20px_50px_rgba(2,12,27,0.72)] border border-sky-300/20 select-none"
        style={{
          width: 'var(--board-size)',
          height: 'var(--board-size)',
        }}
      >
        <div className="relative w-full h-full rounded-xl overflow-hidden bg-[#F4F8FC] ring-1 ring-sky-900/25">
          {/* Vector 15x15 Ludo Board */}
          <svg
            viewBox="0 0 15 15"
            className="w-full h-full block"
            aria-label="Classic Ludo game board"
          >
            {/* 4 Corner Yards */}
            {renderYard('red', 0, 0)}
            {renderYard('green', 9, 0)}
            {renderYard('yellow', 9, 9)}
            {renderYard('blue', 0, 9)}

            {/* Track & Home Stretch Cells */}
            {trackAndStretchCells.map(({ row, col, bg, marker }) => (
              <g key={`cell-${row}-${col}`}>
                <rect
                  x={col}
                  y={row}
                  width={1}
                  height={1}
                  fill={bg}
                  stroke="#BFDBFE"
                  strokeWidth="0.045"
                />
                {marker?.type === 'start' && (
                  <g transform={`translate(${col + 0.16}, ${row + 0.16}) scale(0.0283)`}>
                    <path
                      d={STAR_PATH}
                      fill={marker.color === 'yellow' ? '#0F172A' : '#FFFFFF'}
                      opacity="0.92"
                    />
                  </g>
                )}
                {marker?.type === 'star' && (
                  <g transform={`translate(${col + 0.16}, ${row + 0.16}) scale(0.0283)`}>
                    <path
                      d={STAR_PATH}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </g>
                )}
              </g>
            ))}

            {/* Home Entry Directional Arrows on Entry Turn Cells */}
            {/* Red entry arrow at (7,0) pointing right */}
            <polygon
              points="0.35,7.32 0.72,7.5 0.35,7.68"
              fill={COLOR_THEMES.red.primary}
            />
            {/* Green entry arrow at (0,7) pointing down */}
            <polygon
              points="7.32,0.35 7.5,0.72 7.68,0.35"
              fill={COLOR_THEMES.green.primary}
            />
            {/* Yellow entry arrow at (7,14) pointing left */}
            <polygon
              points="14.65,7.32 14.28,7.5 14.65,7.68"
              fill={COLOR_THEMES.yellow.primary}
            />
            {/* Blue entry arrow at (14,7) pointing up */}
            <polygon
              points="7.32,14.65 7.5,14.28 7.68,14.65"
              fill={COLOR_THEMES.blue.primary}
            />

            {/* Center 3x3 Finishing Home Pinwheel */}
            <g>
              {/* Red Left Triangle */}
              <polygon
                points="6,6 7.5,7.5 6,9"
                fill={COLOR_THEMES.red.primary}
                stroke="#0F172A"
                strokeWidth="0.05"
              />
              {/* Green Top Triangle */}
              <polygon
                points="6,6 9,6 7.5,7.5"
                fill={COLOR_THEMES.green.primary}
                stroke="#0F172A"
                strokeWidth="0.05"
              />
              {/* Yellow Right Triangle */}
              <polygon
                points="9,6 9,9 7.5,7.5"
                fill={COLOR_THEMES.yellow.primary}
                stroke="#0F172A"
                strokeWidth="0.05"
              />
              {/* Blue Bottom Triangle */}
              <polygon
                points="6,9 9,9 7.5,7.5"
                fill={COLOR_THEMES.blue.primary}
                stroke="#0F172A"
                strokeWidth="0.05"
              />
              {/* Center Hub Emblem */}
              <circle
                cx="7.5"
                cy="7.5"
                r="0.42"
                fill="#F4F8FC"
                stroke="#0F172A"
                strokeWidth="0.06"
              />
              <circle cx="7.5" cy="7.5" r="0.18" fill="#0284C7" />
            </g>
          </svg>

          {/* GPU-Accelerated Token Overlay Layer */}
          <div className="absolute inset-0 pointer-events-none">
            {tokenLayouts.map(({ token, xPercent, yPercent, scale, zIndex }) => {
              const isValid = canSelectToken && validTokenIds.has(token.id);
              const theme = COLOR_THEMES[token.color];
              const xGrid = (xPercent / 100) * 15;
              const yGrid = (yPercent / 100) * 15;
              const tx = (xGrid - 0.5) * 100;
              const ty = (yGrid - 0.5) * 100;

              return (
                <button
                  key={token.id}
                  type="button"
                  disabled={!isValid}
                  onClick={() => {
                    if (isValid) onSelectToken(token.id);
                  }}
                  aria-label={`${theme.label} token ${token.index + 1}${
                    isValid ? ' — tap to move' : ''
                  }`}
                  className={`absolute left-0 top-0 flex items-center justify-center rounded-full transition-transform duration-[125ms] ease-out focus-visible:outline-none ${
                    isValid
                      ? 'pointer-events-auto cursor-pointer'
                      : 'pointer-events-none cursor-default'
                  }`}
                  style={{
                    width: '6.666667%',
                    height: '6.666667%',
                    zIndex,
                    transform: `translate3d(${tx}%, ${ty}%, 0) scale(${
                      isValid ? Math.max(scale, 1.08) : scale
                    })`,
                    willChange: 'transform',
                  }}
                >
                  {/* Enlarged invisible hit area for effortless mobile tapping */}
                  {isValid && (
                    <span
                      aria-hidden="true"
                      className="absolute -inset-2.5 rounded-full"
                    />
                  )}

                  {/* Valid move animated ring */}
                  {isValid && (
                    <span
                      aria-hidden="true"
                      className="absolute -inset-1 rounded-full animate-token-pulse"
                      style={{
                        border: `2.5px solid ${theme.primary}`,
                        backgroundColor: theme.ring,
                      }}
                    />
                  )}

                  {/* Tactile Pawn Disc */}
                  <span
                    className="relative w-[78%] h-[78%] rounded-full flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 32% 30%, ${theme.tint} 0%, ${theme.primary} 55%, ${theme.dark} 100%)`,
                      border: isValid
                        ? '2px solid #FFFFFF'
                        : '1.5px solid rgba(255,255,255,0.92)',
                      boxShadow: isValid
                        ? `0 4px 10px rgba(0,0,0,0.45), 0 0 0 1px rgba(15,23,42,0.4)`
                        : '0 2px 5px rgba(0,0,0,0.38), 0 0 0 1px rgba(15,23,42,0.28)',
                    }}
                  >
                    <span
                      className="w-[46%] h-[46%] rounded-full border border-white/60"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.22)',
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);

LudoBoard.displayName = 'LudoBoard';

// Keep PLAYER_START_INDEX referenced cleanly if imported
void PLAYER_START_INDEX;
