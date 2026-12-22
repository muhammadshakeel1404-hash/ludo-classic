import {
  COLOR_THEMES,
  HOME_GOAL_SLOTS,
  HOME_STRETCH,
  MAIN_TRACK,
  PLAYER_START_INDEX,
  SAFE_TRACK_INDICES,
  YARD_SLOTS,
} from '../constants/board';
import {
  GameMode,
  GridCoord,
  MoveOption,
  PersistedGameState,
  PlayerColor,
  PlayerConfig,
  Token,
} from '../types/ludo';

export function getActiveColors(mode: GameMode, botPlayerCount: 2 | 3 | 4): PlayerColor[] {
  if (mode === '2p') return ['red', 'yellow'];
  if (mode === '3p') return ['red', 'green', 'yellow'];
  if (mode === '4p') return ['red', 'green', 'yellow', 'blue'];

  // Computer mode
  if (botPlayerCount === 2) return ['red', 'yellow'];
  if (botPlayerCount === 3) return ['red', 'green', 'yellow'];
  return ['red', 'green', 'yellow', 'blue'];
}

export function createInitialGameState(
  mode: GameMode,
  botPlayerCount: 2 | 3 | 4 = 2,
  customNames?: Partial<Record<PlayerColor, string>>
): PersistedGameState {
  const activeColors = getActiveColors(mode, botPlayerCount);

  const players: PlayerConfig[] = activeColors.map((color, idx) => {
    const isBot = mode === 'bot' && idx > 0;
    const defaultName =
      mode === 'bot'
        ? idx === 0
          ? 'You'
          : `Bot ${idx}`
        : COLOR_THEMES[color].label;

    const provided = customNames?.[color]?.trim();
    return {
      color,
      name: provided && provided.length > 0 ? provided.slice(0, 14) : defaultName,
      isBot,
      captures: 0,
    };
  });

  const tokens: Record<PlayerColor, Token[]> = {
    red: [],
    green: [],
    yellow: [],
    blue: [],
  };

  for (const color of ['red', 'green', 'yellow', 'blue'] as PlayerColor[]) {
    tokens[color] = [0, 1, 2, 3].map((index) => ({
      id: `${color}-${index}`,
      color,
      index,
      step: -1,
    }));
  }

  return {
    version: 1,
    mode,
    botPlayerCount,
    players,
    tokens,
    currentTurnIndex: 0,
    phase: 'ROLL',
    diceValue: null,
    consecutiveSixes: 0,
    winner: null,
    turnCount: 1,
    statusMessage: `${players[0].name}'s turn — Roll dice`,
    updatedAt: Date.now(),
  };
}

export function getGlobalTrackIndex(color: PlayerColor, step: number): number | null {
  if (step < 0 || step > 50) return null;
  return (PLAYER_START_INDEX[color] + step) % 52;
}

export function isTrackSafe(globalIndex: number | null): boolean {
  if (globalIndex === null) return false;
  return SAFE_TRACK_INDICES.has(globalIndex);
}

export function getValidMoves(
  state: PersistedGameState,
  dice: number
): MoveOption[] {
  const activePlayer = state.players[state.currentTurnIndex];
  if (!activePlayer) return [];

  const color = activePlayer.color;
  const playerTokens = state.tokens[color];
  const moves: MoveOption[] = [];

  for (const token of playerTokens) {
    if (token.step === 56) continue;

    if (token.step === -1) {
      if (dice === 6) {
        const startGlobal = getGlobalTrackIndex(color, 0);
        moves.push({
          tokenId: token.id,
          fromStep: -1,
          toStep: 0,
          willCaptureIds: [], // Start square is always safe
          willReachHome: false,
          willLandSafe: isTrackSafe(startGlobal),
        });
      }
      continue;
    }

    const toStep = token.step + dice;
    if (toStep > 56) continue;

    const targetGlobal = getGlobalTrackIndex(color, toStep);
    const landSafe = toStep >= 51 || isTrackSafe(targetGlobal);
    const willCaptureIds: string[] = [];

    if (targetGlobal !== null && !landSafe) {
      for (const otherPlayer of state.players) {
        if (otherPlayer.color === color) continue;
        for (const oppToken of state.tokens[otherPlayer.color]) {
          if (oppToken.step >= 0 && oppToken.step <= 50) {
            const oppGlobal = getGlobalTrackIndex(oppToken.color, oppToken.step);
            if (oppGlobal === targetGlobal) {
              willCaptureIds.push(oppToken.id);
            }
          }
        }
      }
    }

    moves.push({
      tokenId: token.id,
      fromStep: token.step,
      toStep,
      willCaptureIds,
      willReachHome: toStep === 56,
      willLandSafe: landSafe,
    });
  }

  return moves;
}

export function applyCompletedMove(
  state: PersistedGameState,
  move: MoveOption,
  diceValue: number
): {
  nextState: PersistedGameState;
  capturedCount: number;
  reachedHome: boolean;
  bonusTurn: boolean;
  winner: PlayerColor | null;
} {
  const activePlayer = state.players[state.currentTurnIndex];
  const color = activePlayer.color;

  const nextTokens: Record<PlayerColor, Token[]> = {
    red: state.tokens.red.map((t) => ({ ...t })),
    green: state.tokens.green.map((t) => ({ ...t })),
    yellow: state.tokens.yellow.map((t) => ({ ...t })),
    blue: state.tokens.blue.map((t) => ({ ...t })),
  };

  // Move active token
  const activeToken = nextTokens[color].find((t) => t.id === move.tokenId);
  if (activeToken) {
    activeToken.step = move.toStep;
  }

  // Send captured opponent tokens back to base
  let capturedCount = 0;
  if (move.willCaptureIds.length > 0) {
    for (const p of state.players) {
      if (p.color === color) continue;
      for (const t of nextTokens[p.color]) {
        if (move.willCaptureIds.includes(t.id)) {
          t.step = -1;
          capturedCount++;
        }
      }
    }
  }

  const nextPlayers = state.players.map((p, idx) =>
    idx === state.currentTurnIndex
      ? { ...p, captures: p.captures + capturedCount }
      : p
  );

  // Check win condition: all 4 tokens at step 56
  const hasWon = nextTokens[color].every((t) => t.step === 56);
  if (hasWon) {
    return {
      nextState: {
        ...state,
        players: nextPlayers,
        tokens: nextTokens,
        phase: 'GAME_OVER',
        winner: color,
        statusMessage: `${activePlayer.name} wins the match!`,
        updatedAt: Date.now(),
      },
      capturedCount,
      reachedHome: move.willReachHome,
      bonusTurn: false,
      winner: color,
    };
  }

  const bonusTurn = diceValue === 6 || capturedCount > 0 || move.willReachHome;
  const nextTurnIndex = bonusTurn
    ? state.currentTurnIndex
    : (state.currentTurnIndex + 1) % nextPlayers.length;
  const nextPlayer = nextPlayers[nextTurnIndex];

  let statusMessage = `${nextPlayer.name}'s turn — Roll dice`;
  if (bonusTurn) {
    if (capturedCount > 0) {
      statusMessage = `${activePlayer.name} captured! Bonus roll`;
    } else if (move.willReachHome) {
      statusMessage = `${activePlayer.name} reached home! Bonus roll`;
    } else {
      statusMessage = `${activePlayer.name} rolled a 6 — Bonus roll`;
    }
  }

  return {
    nextState: {
      ...state,
      players: nextPlayers,
      tokens: nextTokens,
      currentTurnIndex: nextTurnIndex,
      phase: 'ROLL',
      diceValue: null,
      consecutiveSixes: bonusTurn && diceValue === 6 ? state.consecutiveSixes : 0,
      turnCount: bonusTurn ? state.turnCount : state.turnCount + 1,
      statusMessage,
      updatedAt: Date.now(),
    },
    capturedCount,
    reachedHome: move.willReachHome,
    bonusTurn,
    winner: null,
  };
}

/**
 * Smart tactical AI move selection for computer players.
 */
export function chooseBotMove(
  state: PersistedGameState,
  validMoves: MoveOption[]
): MoveOption {
  const activeColor = state.players[state.currentTurnIndex].color;

  // Gather opponent global positions to evaluate capture risk/escape
  const opponentGlobals: number[] = [];
  for (const p of state.players) {
    if (p.color === activeColor) continue;
    for (const t of state.tokens[p.color]) {
      if (t.step >= 0 && t.step <= 50) {
        const g = getGlobalTrackIndex(t.color, t.step);
        if (g !== null) opponentGlobals.push(g);
      }
    }
  }

  const isThreatened = (globalPos: number | null): boolean => {
    if (globalPos === null || isTrackSafe(globalPos)) return false;
    return opponentGlobals.some((opp) => {
      const dist = (globalPos - opp + 52) % 52;
      return dist >= 1 && dist <= 6;
    });
  };

  let bestMove = validMoves[0];
  let bestScore = -Infinity;

  for (const move of validMoves) {
    let score = 0;

    // 1. Reaching final home triangle
    if (move.willReachHome) score += 120;

    // 2. Capturing an opponent token
    if (move.willCaptureIds.length > 0) {
      score += 105 * move.willCaptureIds.length;
    }

    // 3. Entering home stretch (safe from capture)
    if (move.fromStep <= 50 && move.toStep >= 51 && !move.willReachHome) {
      score += 75;
    }

    // 4. Leaving base on a 6
    if (move.fromStep === -1 && move.toStep === 0) {
      score += 62;
    }

    // 5. Escaping danger if currently threatened
    const currentGlobal = getGlobalTrackIndex(activeColor, move.fromStep);
    const nextGlobal = getGlobalTrackIndex(activeColor, move.toStep);
    if (isThreatened(currentGlobal)) {
      score += 48;
    }

    // 6. Landing on a safe star/start square
    if (move.willLandSafe && move.fromStep !== -1) {
      score += 36;
    }

    // 7. Avoid stepping into immediate danger from a safe square
    if (isTrackSafe(currentGlobal) && isThreatened(nextGlobal)) {
      score -= 32;
    } else if (isThreatened(nextGlobal)) {
      score -= 18;
    }

    // 8. Prefer advancing the furthest token slightly to break ties cleanly
    score += move.toStep * 0.45;

    // Small jitter so identical base tokens don't always pick index 0
    score += Math.random() * 0.5;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

/**
 * Computes exact board position (%) and stacking scale/offset for every visible token.
 */
export interface RenderedTokenLayout {
  token: Token;
  xPercent: number;
  yPercent: number;
  scale: number;
  zIndex: number;
}

export function computeTokenLayouts(
  state: PersistedGameState,
  validTokenIds: Set<string>
): RenderedTokenLayout[] {
  const activeColors = new Set(state.players.map((p) => p.color));
  const allActiveTokens: Token[] = [];

  for (const p of state.players) {
    allActiveTokens.push(...state.tokens[p.color]);
  }

  // Group tokens that share the exact same board square (steps 0..55)
  const cellGroups = new Map<string, Token[]>();
  const homeGoalGroups = new Map<PlayerColor, Token[]>();

  for (const token of allActiveTokens) {
    if (!activeColors.has(token.color)) continue;

    if (token.step === -1) {
      continue;
    }

    if (token.step === 56) {
      const list = homeGoalGroups.get(token.color) ?? [];
      list.push(token);
      homeGoalGroups.set(token.color, list);
      continue;
    }

    let coord: GridCoord;
    if (token.step <= 50) {
      const globalIdx = getGlobalTrackIndex(token.color, token.step)!;
      coord = MAIN_TRACK[globalIdx];
    } else {
      coord = HOME_STRETCH[token.color][token.step - 51];
    }

    const key = `${coord.row},${coord.col}`;
    const group = cellGroups.get(key) ?? [];
    group.push(token);
    cellGroups.set(key, group);
  }

  const layouts: RenderedTokenLayout[] = [];

  // 1. Yard tokens (fixed pad center)
  for (const token of allActiveTokens) {
    if (token.step === -1) {
      const slot = YARD_SLOTS[token.color][token.index];
      const isValid = validTokenIds.has(token.id);
      layouts.push({
        token,
        xPercent: (slot.x / 15) * 100,
        yPercent: (slot.y / 15) * 100,
        scale: 1,
        zIndex: isValid ? 40 : 15,
      });
    }
  }

  // 2. Track & Home-Stretch tokens with automatic anti-overlap stacking
  for (const [key, group] of cellGroups.entries()) {
    const [rowStr, colStr] = key.split(',');
    const baseCol = Number(colStr) + 0.5;
    const baseRow = Number(rowStr) + 0.5;
    const count = group.length;

    const offsets: { dx: number; dy: number; scale: number }[] =
      count === 1
        ? [{ dx: 0, dy: 0, scale: 1 }]
        : count === 2
          ? [
              { dx: -0.17, dy: -0.09, scale: 0.8 },
              { dx: 0.17, dy: 0.09, scale: 0.8 },
            ]
          : count === 3
            ? [
                { dx: 0, dy: -0.18, scale: 0.74 },
                { dx: -0.18, dy: 0.14, scale: 0.74 },
                { dx: 0.18, dy: 0.14, scale: 0.74 },
              ]
            : [
                { dx: -0.17, dy: -0.17, scale: 0.68 },
                { dx: 0.17, dy: -0.17, scale: 0.68 },
                { dx: -0.17, dy: 0.17, scale: 0.68 },
                { dx: 0.17, dy: 0.17, scale: 0.68 },
              ];

    group.forEach((token, idx) => {
      const off = offsets[idx % offsets.length];
      const isValid = validTokenIds.has(token.id);
      layouts.push({
        token,
        xPercent: ((baseCol + off.dx) / 15) * 100,
        yPercent: ((baseRow + off.dy) / 15) * 100,
        scale: isValid ? Math.max(off.scale, 0.85) : off.scale,
        zIndex: isValid ? 45 + idx : 20 + idx,
      });
    });
  }

  // 3. Finished tokens inside center triangles
  for (const [color, group] of homeGoalGroups.entries()) {
    const slots = HOME_GOAL_SLOTS[color];
    group.forEach((token, idx) => {
      const slot = slots[idx % slots.length];
      layouts.push({
        token,
        xPercent: (slot.x / 15) * 100,
        yPercent: (slot.y / 15) * 100,
        scale: 0.68,
        zIndex: 12 + idx,
      });
    });
  }

  return layouts;
}
