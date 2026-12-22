import { PersistedGameState } from '../types/ludo';

const GAME_STORAGE_KEY = 'ludo_classic_game_v1';
const SOUND_STORAGE_KEY = 'ludo_classic_sound_v1';

export function saveGameState(state: PersistedGameState): void {
  try {
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadGameState(): PersistedGameState | null {
  try {
    const raw = localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedGameState;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2 ||
      !parsed.tokens
    ) {
      return null;
    }
    // Migrate legacy default color labels to Winter palette names
    const labelMap: Record<string, Record<string, string>> = {
      red: { Red: 'Brown' },
      green: { Green: 'Pine' },
      yellow: { Yellow: 'Gold' },
      blue: { Blue: 'Frost' },
    };
    parsed.players = parsed.players.map((p) => {
      const mapped = labelMap[p.color]?.[p.name];
      return mapped ? { ...p, name: mapped } : p;
    });
    if (typeof parsed.statusMessage === 'string') {
      parsed.statusMessage = parsed.statusMessage
        .replace(/^Red\b/, 'Brown')
        .replace(/^Green\b/, 'Pine')
        .replace(/^Yellow\b/, 'Gold')
        .replace(/^Blue\b/, 'Frost');
    }
    // Recover gracefully if page refreshed mid-animation
    if (parsed.phase === 'MOVING') {
      parsed.phase = 'ROLL';
      parsed.diceValue = null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearGameState(): void {
  try {
    localStorage.removeItem(GAME_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function saveSoundPreference(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore
  }
}

export function loadSoundPreference(): boolean {
  try {
    const val = localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}
