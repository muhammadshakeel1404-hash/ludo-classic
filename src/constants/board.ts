import { GridCoord, PlayerColor } from '../types/ludo';

export const PLAYER_ORDER: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

export const COLOR_THEMES: Record<
  PlayerColor,
  {
    label: string;
    primary: string;
    dark: string;
    light: string;
    tint: string;
    ring: string;
    text: string;
  }
> = {
  red: {
    label: 'Brown',
    primary: '#7E4121',
    dark: '#4A2410',
    light: '#F3E8DF',
    tint: '#A96946',
    ring: 'rgba(126, 65, 33, 0.45)',
    text: '#FFFFFF',
  },
  green: {
    label: 'Pine',
    primary: '#0F766E',
    dark: '#115E59',
    light: '#CCFBF1',
    tint: '#2DD4BF',
    ring: 'rgba(15, 118, 110, 0.45)',
    text: '#FFFFFF',
  },
  yellow: {
    label: 'Gold',
    primary: '#C8962E',
    dark: '#855F12',
    light: '#FEF3C7',
    tint: '#E8BC58',
    ring: 'rgba(200, 150, 46, 0.45)',
    text: '#0F172A',
  },
  blue: {
    label: 'Frost',
    primary: '#0284C7',
    dark: '#075985',
    light: '#E0F2FE',
    tint: '#38BDF8',
    ring: 'rgba(2, 132, 199, 0.45)',
    text: '#FFFFFF',
  },
};

/**
 * 52-cell clockwise outer track on a 15x15 Ludo grid (0..14).
 * Index 0 is Red's start square at (row: 6, col: 1).
 */
export const MAIN_TRACK: GridCoord[] = [
  // Red arm top row moving right (0..4)
  { row: 6, col: 1 }, // 0 - Red Start (Safe)
  { row: 6, col: 2 }, // 1
  { row: 6, col: 3 }, // 2
  { row: 6, col: 4 }, // 3
  { row: 6, col: 5 }, // 4
  // Green arm left col moving up (5..10)
  { row: 5, col: 6 }, // 5
  { row: 4, col: 6 }, // 6
  { row: 3, col: 6 }, // 7
  { row: 2, col: 6 }, // 8 - Star Safe
  { row: 1, col: 6 }, // 9
  { row: 0, col: 6 }, // 10
  // Top turn (11..12)
  { row: 0, col: 7 }, // 11
  { row: 0, col: 8 }, // 12
  // Green arm right col moving down (13..17)
  { row: 1, col: 8 }, // 13 - Green Start (Safe)
  { row: 2, col: 8 }, // 14
  { row: 3, col: 8 }, // 15
  { row: 4, col: 8 }, // 16
  { row: 5, col: 8 }, // 17
  // Yellow arm top row moving right (18..23)
  { row: 6, col: 9 }, // 18
  { row: 6, col: 10 }, // 19
  { row: 6, col: 11 }, // 20
  { row: 6, col: 12 }, // 21 - Star Safe
  { row: 6, col: 13 }, // 22
  { row: 6, col: 14 }, // 23
  // Right turn (24..25)
  { row: 7, col: 14 }, // 24
  { row: 8, col: 14 }, // 25
  // Yellow arm bottom row moving left (26..30)
  { row: 8, col: 13 }, // 26 - Yellow Start (Safe)
  { row: 8, col: 12 }, // 27
  { row: 8, col: 11 }, // 28
  { row: 8, col: 10 }, // 29
  { row: 8, col: 9 }, // 30
  // Blue arm right col moving down (31..36)
  { row: 9, col: 8 }, // 31
  { row: 10, col: 8 }, // 32
  { row: 11, col: 8 }, // 33
  { row: 12, col: 8 }, // 34 - Star Safe
  { row: 13, col: 8 }, // 35
  { row: 14, col: 8 }, // 36
  // Bottom turn (37..38)
  { row: 14, col: 7 }, // 37
  { row: 14, col: 6 }, // 38
  // Blue arm left col moving up (39..43)
  { row: 13, col: 6 }, // 39 - Blue Start (Safe)
  { row: 12, col: 6 }, // 40
  { row: 11, col: 6 }, // 41
  { row: 10, col: 6 }, // 42
  { row: 9, col: 6 }, // 43
  // Red arm bottom row moving left (44..49)
  { row: 8, col: 5 }, // 44
  { row: 8, col: 4 }, // 45
  { row: 8, col: 3 }, // 46
  { row: 8, col: 2 }, // 47 - Star Safe
  { row: 8, col: 1 }, // 48
  { row: 8, col: 0 }, // 49
  // Left turn (50..51)
  { row: 7, col: 0 }, // 50
  { row: 6, col: 0 }, // 51
];

export const PLAYER_START_INDEX: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

/**
 * Global track indices that protect any token standing on them.
 * Includes the 4 player start squares and 4 star squares.
 */
export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export const STAR_ONLY_INDICES = new Set<number>([8, 21, 34, 47]);

/**
 * Private 5-cell home stretches (steps 51..55).
 */
export const HOME_STRETCH: Record<PlayerColor, GridCoord[]> = {
  red: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
  ],
  green: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
  ],
  yellow: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
  ],
  blue: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
  ],
};

/**
 * Exact center coordinates (in 0..15 grid units) for the 4 base token pads in each yard.
 */
export const YARD_SLOTS: Record<PlayerColor, { x: number; y: number }[]> = {
  red: [
    { x: 1.9, y: 1.9 },
    { x: 4.1, y: 1.9 },
    { x: 1.9, y: 4.1 },
    { x: 4.1, y: 4.1 },
  ],
  green: [
    { x: 10.9, y: 1.9 },
    { x: 13.1, y: 1.9 },
    { x: 10.9, y: 4.1 },
    { x: 13.1, y: 4.1 },
  ],
  yellow: [
    { x: 10.9, y: 10.9 },
    { x: 13.1, y: 10.9 },
    { x: 10.9, y: 13.1 },
    { x: 13.1, y: 13.1 },
  ],
  blue: [
    { x: 1.9, y: 10.9 },
    { x: 4.1, y: 10.9 },
    { x: 1.9, y: 13.1 },
    { x: 4.1, y: 13.1 },
  ],
};

/**
 * Center coordinates (in 0..15 grid units) inside the 3x3 finishing home triangles (step === 56).
 */
export const HOME_GOAL_SLOTS: Record<PlayerColor, { x: number; y: number }[]> = {
  red: [
    { x: 6.48, y: 7.1 },
    { x: 6.48, y: 7.9 },
    { x: 6.85, y: 7.5 },
    { x: 6.32, y: 7.5 },
  ],
  green: [
    { x: 7.1, y: 6.48 },
    { x: 7.9, y: 6.48 },
    { x: 7.5, y: 6.85 },
    { x: 7.5, y: 6.32 },
  ],
  yellow: [
    { x: 8.52, y: 7.1 },
    { x: 8.52, y: 7.9 },
    { x: 8.15, y: 7.5 },
    { x: 8.68, y: 7.5 },
  ],
  blue: [
    { x: 7.1, y: 8.52 },
    { x: 7.9, y: 8.52 },
    { x: 7.5, y: 8.15 },
    { x: 7.5, y: 8.68 },
  ],
};
