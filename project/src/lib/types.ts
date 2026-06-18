export type { Problem } from './problems';

export interface Player {
  id: string;
  name: string;
  playerId: string;
  ready: boolean;
  code: string;
  language: string;
}

export interface Room {
  code: string;
  players: Player[];
  problem: import('./problems').Problem | null;
  status: 'waiting' | 'starting' | 'playing' | 'finished';
  messages: ChatMessage[];
  winner: string | null;
}

export interface ChatMessage {
  sender: string;
  text: string;
  timestamp: number;
}

export interface TestResult {
  passed: boolean;
  input: unknown[];
  expected: unknown;
  got: unknown;
  error?: string;
}

export type Language = 'javascript' | 'python' | 'cpp';
