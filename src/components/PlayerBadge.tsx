import React from 'react';
import { Bot, User } from 'lucide-react';
import { COLOR_THEMES } from '../constants/board';
import { PlayerConfig, Token } from '../types/ludo';

interface PlayerBadgeProps {
  player: PlayerConfig;
  tokens: Token[];
  isActive: boolean;
  align?: 'left' | 'right';
}

export const PlayerBadge: React.FC<PlayerBadgeProps> = React.memo(
  ({ player, tokens, isActive, align = 'left' }) => {
    const theme = COLOR_THEMES[player.color];
    const finishedCount = tokens.filter((t) => t.step === 56).length;

    return (
      <div
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all duration-150 min-w-0 ${
          align === 'right' ? 'flex-row-reverse text-right' : 'flex-row text-left'
        } ${
          isActive
            ? 'bg-[#12263F]/95 border-sky-300/45 shadow-lg'
            : 'bg-[#0B182B]/80 border-sky-200/10 opacity-75'
        }`}
        style={
          isActive
            ? {
                boxShadow: `0 0 0 1.5px ${theme.primary}, 0 6px 16px -4px ${theme.ring}`,
              }
            : undefined
        }
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-inner"
          style={{
            backgroundColor: theme.primary,
            color: theme.text,
          }}
        >
          {player.isBot ? (
            <Bot className="w-4 h-4" aria-hidden="true" />
          ) : (
            <User className="w-4 h-4" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`text-xs sm:text-sm font-semibold truncate block ${
                isActive ? 'text-white' : 'text-slate-300'
              }`}
            >
              {player.name}
            </span>
          </div>

          <div
            className={`flex items-center gap-1 mt-0.5 ${
              align === 'right' ? 'justify-end' : 'justify-start'
            }`}
            aria-label={`${finishedCount} of 4 tokens home`}
          >
            {[0, 1, 2, 3].map((pipIdx) => (
              <span
                key={pipIdx}
                className="w-2 h-2 rounded-full transition-colors duration-150"
                style={{
                  backgroundColor:
                    pipIdx < finishedCount ? theme.primary : '#334155',
                  boxShadow:
                    pipIdx < finishedCount
                      ? `0 0 6px ${theme.ring}`
                      : undefined,
                }}
              />
            ))}
            <span className="text-[11px] font-medium text-slate-400 tabular-nums ml-1">
              {finishedCount}/4
            </span>
          </div>
        </div>
      </div>
    );
  }
);

PlayerBadge.displayName = 'PlayerBadge';
