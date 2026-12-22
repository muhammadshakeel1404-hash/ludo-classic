import React, { useState } from 'react';
import { Bot, Play, RotateCcw, Users } from 'lucide-react';
import { COLOR_THEMES } from '../constants/board';
import { GameMode, PersistedGameState, PlayerColor } from '../types/ludo';
import { getActiveColors } from '../utils/ludoEngine';

interface StartScreenProps {
  savedGame: PersistedGameState | null;
  onStartNewGame: (
    mode: GameMode,
    botPlayerCount: 2 | 3 | 4,
    customNames: Partial<Record<PlayerColor, string>>
  ) => void;
  onResumeGame: () => void;
}

const MODE_OPTIONS: {
  id: GameMode;
  title: string;
  subtitle: string;
  icon: 'users' | 'bot';
}[] = [
  { id: '2p', title: '2 Players', subtitle: 'Diagonal duel', icon: 'users' },
  { id: '3p', title: '3 Players', subtitle: 'Pass & play', icon: 'users' },
  { id: '4p', title: '4 Players', subtitle: 'Full board', icon: 'users' },
  {
    id: 'bot',
    title: 'vs Computer',
    subtitle: 'Smart AI bots',
    icon: 'bot',
  },
];

export const StartScreen: React.FC<StartScreenProps> = ({
  savedGame,
  onStartNewGame,
  onResumeGame,
}) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>(
    savedGame?.mode ?? 'bot'
  );
  const [botPlayerCount, setBotPlayerCount] = useState<2 | 3 | 4>(
    savedGame?.botPlayerCount ?? 2
  );
  const [names, setNames] = useState<Partial<Record<PlayerColor, string>>>({});

  const activeColors = getActiveColors(selectedMode, botPlayerCount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNewGame(selectedMode, botPlayerCount, names);
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center px-4 py-6 bg-[#07111F] text-slate-100"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 18%, rgba(56, 189, 248, 0.14) 0%, rgba(12, 26, 48, 0.72) 48%, #050C18 100%)',
      }}
    >
      <div className="w-full max-w-md animate-pop-in">
        {/* Bespoke Winter Ludo Mark & Title */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#10233B] border border-sky-300/25 p-2 mb-3 shadow-lg">
            <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
              <rect x="2" y="2" width="12" height="12" rx="3" fill="#7E4121" />
              <rect x="18" y="2" width="12" height="12" rx="3" fill="#0F766E" />
              <rect x="18" y="18" width="12" height="12" rx="3" fill="#C8962E" />
              <rect x="2" y="18" width="12" height="12" rx="3" fill="#0284C7" />
              <circle cx="16" cy="16" r="4.5" fill="#F4F8FC" stroke="#0F172A" strokeWidth="1.5" />
            </svg>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Ludo Classic
          </h1>
          <p className="text-sm text-sky-200/70 mt-1">
            Roll 6 to enter · Safe stars · Exact finish
          </p>
        </div>

        {/* Resume Banner if an unfinished match exists */}
        {savedGame && !savedGame.winner && (
          <button
            type="button"
            onClick={onResumeGame}
            className="w-full mb-4 flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-teal-700 hover:bg-teal-600 active:scale-[0.99] text-white font-semibold shadow-lg transition-all duration-150 cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-sm sm:text-base">
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              Resume Saved Match
            </span>
            <span className="text-xs text-emerald-100 tabular-nums">
              Turn {savedGame.turnCount}
            </span>
          </button>
        )}

        {/* Mode & Player Setup Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#0D1C30]/90 border border-sky-200/15 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4"
        >
          <div>
            <span className="block text-xs font-semibold text-sky-200/70 mb-2.5">
              Select Game Mode
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {MODE_OPTIONS.map((opt) => {
                const active = selectedMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedMode(opt.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer min-h-[54px] ${
                      active
                        ? 'bg-[#152B47] border-sky-300 text-white shadow-md'
                        : 'bg-[#081322]/75 border-sky-200/10 text-slate-300 hover:border-sky-200/25'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-sky-300 text-slate-950'
                          : 'bg-[#10233B] text-sky-200/70'
                      }`}
                    >
                      {opt.icon === 'bot' ? (
                        <Bot className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Users className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold leading-tight">
                        {opt.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {opt.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bot Count Selector when vs Computer is chosen */}
          {selectedMode === 'bot' && (
            <div>
              <span className="block text-xs font-semibold text-slate-400 mb-2">
                Opponents
              </span>
              <div className="grid grid-cols-3 gap-2">
                {([2, 3, 4] as const).map((count) => {
                  const active = botPlayerCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setBotPlayerCount(count)}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#152B47] border-sky-300 text-white'
                          : 'bg-[#081322]/75 border-sky-200/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {count - 1} {count - 1 === 1 ? 'Bot' : 'Bots'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact Player Names */}
          <div>
            <span className="block text-xs font-semibold text-slate-400 mb-2">
              Players
            </span>
            <div className="grid grid-cols-2 gap-2">
              {activeColors.map((color, idx) => {
                const theme = COLOR_THEMES[color];
                const isBot = selectedMode === 'bot' && idx > 0;
                const defaultName =
                  selectedMode === 'bot'
                    ? idx === 0
                      ? 'You'
                      : `Bot ${idx}`
                    : theme.label;

                return (
                  <div
                    key={color}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#081322]/80 border border-sky-200/10 focus-within:border-sky-300/45"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: theme.primary }}
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      maxLength={14}
                      value={names[color] ?? ''}
                      onChange={(e) =>
                        setNames((prev) => ({
                          ...prev,
                          [color]: e.target.value,
                        }))
                      }
                      placeholder={defaultName}
                      aria-label={`${theme.label} player name`}
                      className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                    {isBot && (
                      <Bot
                        className="w-3.5 h-3.5 text-slate-500 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-sky-300 hover:bg-sky-200 active:scale-[0.99] text-slate-950 font-display font-bold text-base shadow-lg transition-all duration-150 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            Start Game
          </button>
        </form>
      </div>
    </div>
  );
};
