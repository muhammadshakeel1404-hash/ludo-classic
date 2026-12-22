export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';

export type GameMode = '2p' | '3p' | '4p' | 'bot';

export type TurnPhase = 'ROLL' | 'SELECT' | 'MOVING' | 'GAME_OVER';

export interface Token {
  id: string;
  color: PlayerColor;
  index: number; // 0..3
  /**
   * -1 = in home base yard
   * 0..50 = shared outer track relative to player's start square
   * 51..55 = player's private home stretch column
   * 56 = reached final center home
   */
  step: number;
}

export interface PlayerConfig {
  color: PlayerColor;
  name: string;
  isBot: boolean;
  captures: number;
}

export interface MoveOption {
  tokenId: string;
  fromStep: number;
  toStep: number;
  willCaptureIds: string[];
  willReachHome: boolean;
  willLandSafe: boolean;
}

export interface PersistedGameState {
  version: number;
  mode: GameMode;
  botPlayerCount: 2 | 3 | 4;
  players: PlayerConfig[];
  tokens: Record<PlayerColor, Token[]>;
  currentTurnIndex: number;
  phase: TurnPhase;
  diceValue: number | null;
  consecutiveSixes: number;
  winner: PlayerColor | null;
  turnCount: number;
  statusMessage: string;
  updatedAt: number;
}

export interface GridCoord {
  row: number;
  col: number;
}
