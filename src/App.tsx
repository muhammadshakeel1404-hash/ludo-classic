import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { Dice } from './components/Dice';
import { LudoBoard } from './components/LudoBoard';
import { PlayerBadge } from './components/PlayerBadge';
import { StartScreen } from './components/StartScreen';
import { VictoryModal } from './components/VictoryModal';
import { COLOR_THEMES } from './constants/board';
import {
  GameMode,
  MoveOption,
  PersistedGameState,
  PlayerColor,
} from './types/ludo';
import {
  applyCompletedMove,
  chooseBotMove,
  createInitialGameState,
  getValidMoves,
} from './utils/ludoEngine';
import { soundEngine } from './utils/sound';
import {
  clearGameState,
  loadGameState,
  loadSoundPreference,
  saveGameState,
  saveSoundPreference,
} from './utils/storage';

type ScreenView = 'START' | 'PLAY';

export default function App() {
  const [savedGame, setSavedGame] = useState<PersistedGameState | null>(() =>
    loadGameState()
  );
  const [screen, setScreen] = useState<ScreenView>(() => {
    const existing = loadGameState();
    return existing && !existing.winner ? 'PLAY' : 'START';
  });
  const [gameState, setGameState] = useState<PersistedGameState | null>(() => {
    const existing = loadGameState();
    return existing && !existing.winner ? existing : null;
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const pref = loadSoundPreference();
    soundEngine.setEnabled(pref);
    return pref;
  });

  const [isRolling, setIsRolling] = useState(false);
  const [rollingFace, setRollingFace] = useState<number>(1);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [recentRolls, setRecentRolls] = useState<number[]>([]);

  const timersRef = useRef<number[]>([]);
  const gameStateRef = useRef<PersistedGameState | null>(gameState);
  gameStateRef.current = gameState;

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Persist every settled game state to Local Storage
  useEffect(() => {
    if (gameState && gameState.phase !== 'MOVING') {
      saveGameState(gameState);
      setSavedGame(gameState);
    }
  }, [gameState]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      saveSoundPreference(next);
      return next;
    });
  }, []);

  const handleStartNewGame = useCallback(
    (
      mode: GameMode,
      botPlayerCount: 2 | 3 | 4,
      customNames: Partial<Record<PlayerColor, string>>
    ) => {
      clearAllTimers();
      setIsRolling(false);
      setConfirmRestart(false);
      setRecentRolls([]);
      const fresh = createInitialGameState(mode, botPlayerCount, customNames);
      setGameState(fresh);
      setSavedGame(fresh);
      saveGameState(fresh);
      setScreen('PLAY');
    },
    [clearAllTimers]
  );

  const handleResumeSaved = useCallback(() => {
    const existing = loadGameState();
    if (!existing) return;
    clearAllTimers();
    setIsRolling(false);
    setConfirmRestart(false);
    setRecentRolls([]);
    setGameState(existing);
    setScreen('PLAY');
  }, [clearAllTimers]);

  const handlePlayAgain = useCallback(() => {
    if (!gameState) return;
    clearAllTimers();
    setIsRolling(false);
    setConfirmRestart(false);
    setRecentRolls([]);
    const customNames: Partial<Record<PlayerColor, string>> = {};
    for (const p of gameState.players) {
      customNames[p.color] = p.name;
    }
    const fresh = createInitialGameState(
      gameState.mode,
      gameState.botPlayerCount,
      customNames
    );
    setGameState(fresh);
    saveGameState(fresh);
  }, [clearAllTimers, gameState]);

  const handleOpenModeMenu = useCallback(() => {
    clearAllTimers();
    setIsRolling(false);
    setConfirmRestart(false);
    if (gameState?.winner) {
      clearGameState();
      setSavedGame(null);
    }
    setScreen('START');
  }, [clearAllTimers, gameState?.winner]);

  const activePlayer = gameState
    ? gameState.players[gameState.currentTurnIndex]
    : null;

  const validMoves = useMemo(() => {
    if (
      !gameState ||
      gameState.phase !== 'SELECT' ||
      gameState.diceValue === null
    ) {
      return [];
    }
    return getValidMoves(gameState, gameState.diceValue);
  }, [gameState]);

  const validTokenIds = useMemo(
    () => new Set(validMoves.map((m) => m.tokenId)),
    [validMoves]
  );

  const executeMove = useCallback(
    (move: MoveOption) => {
      const current = gameStateRef.current;
      if (!current || current.phase !== 'SELECT' || current.diceValue === null) {
        return;
      }

      const rolledValue = current.diceValue;
      const activeColor = current.players[current.currentTurnIndex].color;

      // Lock input during step-by-step hop animation
      setGameState((prev) =>
        prev
          ? {
              ...prev,
              phase: 'MOVING',
            }
          : null
      );

      if (move.fromStep === -1) {
        // Leaving home base yard to start square (0)
        scheduleTimer(() => {
          soundEngine.playStepHop(0);
          setGameState((prev) => {
            if (!prev) return null;
            const nextTokens = {
              ...prev.tokens,
              [activeColor]: prev.tokens[activeColor].map((t) =>
                t.id === move.tokenId ? { ...t, step: 0 } : t
              ),
            };
            return { ...prev, tokens: nextTokens };
          });

          scheduleTimer(() => {
            setGameState((prev) => {
              if (!prev) return null;
              const outcome = applyCompletedMove(prev, move, rolledValue);
              return outcome.nextState;
            });
          }, 150);
        }, 60);
        return;
      }

      const totalHops = move.toStep - move.fromStep;
      const hopDuration = 125;

      for (let hop = 1; hop <= totalHops; hop++) {
        const targetStep = move.fromStep + hop;
        scheduleTimer(() => {
          soundEngine.playStepHop(hop - 1);
          setGameState((prev) => {
            if (!prev) return null;
            const nextTokens = {
              ...prev.tokens,
              [activeColor]: prev.tokens[activeColor].map((t) =>
                t.id === move.tokenId ? { ...t, step: targetStep } : t
              ),
            };
            return { ...prev, tokens: nextTokens };
          });
        }, hop * hopDuration);
      }

      // Settle move, process captures, bonus turn, or victory after final hop
      scheduleTimer(() => {
        setGameState((prev) => {
          if (!prev) return null;
          const outcome = applyCompletedMove(prev, move, rolledValue);
          if (outcome.winner) {
            soundEngine.playWinFanfare();
          } else if (outcome.capturedCount > 0) {
            soundEngine.playCapture();
          } else if (outcome.reachedHome) {
            soundEngine.playReachHome();
          }
          return outcome.nextState;
        });
      }, totalHops * hopDuration + 110);
    },
    [scheduleTimer]
  );

  const handleSelectToken = useCallback(
    (tokenId: string) => {
      const current = gameStateRef.current;
      if (!current || current.phase !== 'SELECT') return;
      const currentPlayer = current.players[current.currentTurnIndex];
      if (!currentPlayer || currentPlayer.isBot) return;

      const move = validMoves.find((m) => m.tokenId === tokenId);
      if (move) {
        executeMove(move);
      }
    },
    [executeMove, validMoves]
  );

  const handleRollDice = useCallback(() => {
    const current = gameStateRef.current;
    if (
      !current ||
      current.phase !== 'ROLL' ||
      current.diceValue !== null ||
      isRolling
    ) {
      return;
    }

    setIsRolling(true);
    setConfirmRestart(false);
    soundEngine.playDiceRoll();

    // Quick visual dice cycle
    [65, 130, 195].forEach((delay) => {
      scheduleTimer(() => {
        setRollingFace(Math.floor(Math.random() * 6) + 1);
      }, delay);
    });

    scheduleTimer(() => {
      const rolled = Math.floor(Math.random() * 6) + 1;
      setRollingFace(rolled);
      setIsRolling(false);
      setRecentRolls((prev) => [rolled, ...prev].slice(0, 4));

      const latest = gameStateRef.current;
      if (!latest || latest.phase !== 'ROLL') return;

      const player = latest.players[latest.currentTurnIndex];
      const nextSixes = rolled === 6 ? latest.consecutiveSixes + 1 : 0;

      // Three consecutive 6s forfeits the turn in classic Ludo
      if (nextSixes >= 3) {
        setGameState({
          ...latest,
          diceValue: rolled,
          consecutiveSixes: nextSixes,
          statusMessage: `Three 6s in a row — ${player.name}'s turn passed`,
        });

        scheduleTimer(() => {
          setGameState((prev) => {
            if (!prev) return null;
            const nextIdx = (prev.currentTurnIndex + 1) % prev.players.length;
            const nextP = prev.players[nextIdx];
            return {
              ...prev,
              currentTurnIndex: nextIdx,
              phase: 'ROLL',
              diceValue: null,
              consecutiveSixes: 0,
              turnCount: prev.turnCount + 1,
              statusMessage: `${nextP.name}'s turn — Roll dice`,
              updatedAt: Date.now(),
            };
          });
        }, 850);
        return;
      }

      const moves = getValidMoves(latest, rolled);

      if (moves.length === 0) {
        setGameState({
          ...latest,
          diceValue: rolled,
          consecutiveSixes: nextSixes,
          statusMessage: `${player.name} rolled ${rolled} — No valid moves`,
        });

        scheduleTimer(() => {
          setGameState((prev) => {
            if (!prev) return null;
            const nextIdx = (prev.currentTurnIndex + 1) % prev.players.length;
            const nextP = prev.players[nextIdx];
            return {
              ...prev,
              currentTurnIndex: nextIdx,
              phase: 'ROLL',
              diceValue: null,
              consecutiveSixes: 0,
              turnCount: prev.turnCount + 1,
              statusMessage: `${nextP.name}'s turn — Roll dice`,
              updatedAt: Date.now(),
            };
          });
        }, 780);
        return;
      }

      setGameState({
        ...latest,
        phase: 'SELECT',
        diceValue: rolled,
        consecutiveSixes: nextSixes,
        statusMessage: player.isBot
          ? `${player.name} rolled ${rolled}`
          : `Rolled ${rolled} — Tap a highlighted token`,
        updatedAt: Date.now(),
      });
    }, 280);
  }, [isRolling, scheduleTimer]);

  // Computer Bot turn automation
  useEffect(() => {
    if (screen !== 'PLAY' || !gameState || isRolling) return;
    const player = gameState.players[gameState.currentTurnIndex];
    if (!player || !player.isBot) return;

    if (gameState.phase === 'ROLL' && gameState.diceValue === null) {
      const id = window.setTimeout(() => {
        handleRollDice();
      }, 520);
      return () => window.clearTimeout(id);
    }

    if (gameState.phase === 'SELECT' && validMoves.length > 0) {
      const id = window.setTimeout(() => {
        const chosen = chooseBotMove(gameState, validMoves);
        executeMove(chosen);
      }, 460);
      return () => window.clearTimeout(id);
    }
  }, [executeMove, gameState, handleRollDice, isRolling, screen, validMoves]);

  // Keyboard shortcut (Space / Enter) for rolling dice on desktop
  useEffect(() => {
    if (screen !== 'PLAY' || !gameState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      if (
        document.activeElement &&
        document.activeElement.tagName === 'BUTTON'
      ) {
        return;
      }
      const player = gameState.players[gameState.currentTurnIndex];
      if (
        player &&
        !player.isBot &&
        gameState.phase === 'ROLL' &&
        !isRolling
      ) {
        e.preventDefault();
        handleRollDice();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleRollDice, isRolling, screen]);

  if (screen === 'START' || !gameState || !activePlayer) {
    return (
      <StartScreen
        savedGame={savedGame}
        onStartNewGame={handleStartNewGame}
        onResumeGame={handleResumeSaved}
      />
    );
  }

  const canHumanRoll =
    !activePlayer.isBot &&
    gameState.phase === 'ROLL' &&
    gameState.diceValue === null &&
    !isRolling;
  const canHumanSelect =
    !activePlayer.isBot && gameState.phase === 'SELECT' && !isRolling;

  const findPlayer = (color: PlayerColor) =>
    gameState.players.find((p) => p.color === color);

  const redPlayer = findPlayer('red');
  const greenPlayer = findPlayer('green');
  const yellowPlayer = findPlayer('yellow');
  const bluePlayer = findPlayer('blue');

  const activeTheme = COLOR_THEMES[activePlayer.color];

  return (
    <div
      className="ludo-stage h-[100dvh] w-full flex flex-col bg-[#07111F] text-slate-100 overflow-hidden select-none"
      style={{
        backgroundImage: `radial-gradient(circle at 50% 52%, ${activeTheme.ring.replace('0.45', '0.15')} 0%, rgba(14, 34, 62, 0.72) 48%, #050C18 100%)`,
      }}
    >
      {/* Compact Game Top Bar */}
      <header className="h-12 shrink-0 px-3 sm:px-5 flex items-center justify-between border-b border-sky-200/10 bg-[#050E1B]/75">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            Ludo
          </span>
          <span className="text-xs text-slate-400 tabular-nums">
            Turn {gameState.turnCount}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute game sounds' : 'Enable game sounds'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-500" aria-hidden="true" />
            )}
          </button>

          {confirmRestart ? (
            <div className="flex items-center gap-1 bg-[#10233B] rounded-xl p-1">
              <button
                type="button"
                onClick={handlePlayAgain}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-sky-300 text-slate-950 cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="px-2 py-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestart(true)}
              aria-label="Restart match"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-[#12263F] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenModeMenu}
            aria-label="Change game mode"
            className="h-10 px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-sky-100 bg-[#12263F] hover:bg-[#193354] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mode</span>
          </button>
        </div>
      </header>

      {/* Main Responsive Arena: Mobile Portrait Stack · Compact Landscape · Wide Balanced 3-Column Tabletop */}
      <main className="flex-1 min-h-0 flex flex-col landscape:min-[560px]:flex-row items-center justify-center gap-2 sm:gap-4 lg:gap-6 px-2 py-2 sm:px-5">
        {/* Left Wing on Wide Landscape: Players Roster & Rule Reminders */}
        <section
          aria-label="Match players"
          className="hidden landscape:min-[900px]:flex flex-col justify-between gap-3 w-56 shrink-0 p-3.5 rounded-2xl bg-[#0D1C30]/85 border border-sky-200/15 shadow-lg"
        >
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-sky-200/70 px-0.5">
              Players
            </h2>
            <div className="grid grid-cols-1 gap-2">
              {gameState.players.map((p) => (
                <PlayerBadge
                  key={p.color}
                  player={p}
                  tokens={gameState.tokens[p.color]}
                  isActive={activePlayer.color === p.color}
                  align="left"
                />
              ))}
            </div>
          </div>

          <div className="pt-2.5 border-t border-sky-200/10 text-[11px] leading-relaxed text-sky-100/60 space-y-1">
            <div>Roll 6 to exit base</div>
            <div>Stars &amp; starts are safe</div>
            <div>Capture or home = bonus roll</div>
          </div>
        </section>

        {/* Center Arena: Portrait Badges + Classic 15x15 Ludo Board */}
        <div className="flex flex-col items-center justify-center gap-1.5 sm:gap-2">
          {/* Portrait Top Player Row (Red & Green) */}
          <div
            className="grid grid-cols-2 gap-2 landscape:min-[560px]:hidden"
            style={{ width: 'var(--board-size)' }}
          >
            <div>
              {redPlayer && (
                <PlayerBadge
                  player={redPlayer}
                  tokens={gameState.tokens.red}
                  isActive={activePlayer.color === 'red'}
                  align="left"
                />
              )}
            </div>
            <div>
              {greenPlayer && (
                <PlayerBadge
                  player={greenPlayer}
                  tokens={gameState.tokens.green}
                  isActive={activePlayer.color === 'green'}
                  align="right"
                />
              )}
            </div>
          </div>

          {/* Classic 15x15 Ludo Board */}
          <LudoBoard
            gameState={gameState}
            validTokenIds={validTokenIds}
            canSelectToken={canHumanSelect}
            onSelectToken={handleSelectToken}
          />

          {/* Portrait Bottom Player Row (Blue & Yellow) */}
          <div
            className="grid grid-cols-2 gap-2 landscape:min-[560px]:hidden"
            style={{ width: 'var(--board-size)' }}
          >
            <div>
              {bluePlayer && (
                <PlayerBadge
                  player={bluePlayer}
                  tokens={gameState.tokens.blue}
                  isActive={activePlayer.color === 'blue'}
                  align="left"
                />
              )}
            </div>
            <div>
              {yellowPlayer && (
                <PlayerBadge
                  player={yellowPlayer}
                  tokens={gameState.tokens.yellow}
                  isActive={activePlayer.color === 'yellow'}
                  align="right"
                />
              )}
            </div>
          </div>
        </div>

        {/* Right Wing / Bottom Dock: Turn & Interactive Dice Stage */}
        <aside className="w-full max-w-[var(--board-size)] landscape:min-[560px]:w-60 landscape:min-[900px]:w-56 landscape:min-[560px]:max-w-none shrink-0 flex flex-col gap-2.5">
          {/* Compact Landscape Player Roster (hidden on Wide Landscape where Left Wing displays it) */}
          <div className="hidden landscape:min-[560px]:grid landscape:min-[900px]:hidden grid-cols-1 gap-1.5">
            {gameState.players.map((p) => (
              <PlayerBadge
                key={p.color}
                player={p}
                tokens={gameState.tokens[p.color]}
                isActive={activePlayer.color === p.color}
                align="left"
              />
            ))}
          </div>

          {/* Interactive Dice & Turn Control Card */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 sm:p-4 rounded-2xl bg-[#0D1C30]/85 border border-sky-200/15 shadow-lg landscape:min-[560px]:flex-col landscape:min-[560px]:text-center landscape:min-[900px]:py-5">
            <div className="min-w-0 flex-1 landscape:min-[560px]:w-full">
              <div className="flex items-center gap-2 landscape:min-[560px]:justify-center">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: activeTheme.primary }}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-sky-100/80 truncate">
                  {activePlayer.name}
                  {activePlayer.isBot ? ' (Bot)' : ''}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-white mt-1 leading-snug">
                {gameState.statusMessage}
              </p>
            </div>

            <div className="shrink-0 flex items-center justify-center landscape:min-[560px]:py-2">
              <Dice
                value={isRolling ? rollingFace : gameState.diceValue}
                isRolling={isRolling}
                canRoll={canHumanRoll}
                activeColor={activePlayer.color}
                onRoll={handleRollDice}
              />
            </div>

            {recentRolls.length > 0 && (
              <div className="hidden landscape:min-[900px]:flex items-center justify-center gap-2 text-xs text-sky-200/70 pt-2 border-t border-sky-200/10 w-full tabular-nums">
                <span>Recent:</span>
                <span className="text-white font-semibold">
                  {recentRolls.join(' · ')}
                </span>
              </div>
            )}

            <div className="hidden landscape:min-[900px]:block text-[11px] text-sky-200/50">
              Press Space to roll
            </div>
          </div>
        </aside>
      </main>

      {/* Winner Celebration Modal */}
      {gameState.winner && (
        <VictoryModal
          winnerColor={gameState.winner}
          players={gameState.players}
          turnCount={gameState.turnCount}
          onPlayAgain={handlePlayAgain}
          onChangeMode={handleOpenModeMenu}
        />
      )}
    </div>
  );
}
