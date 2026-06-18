import { supabase } from './supabase';
import { problems } from './problems';
import type { Language } from './types';

export type GameStatus = 'waiting' | 'starting' | 'playing' | 'finished';

export interface RoomRow {
  id: string;
  code: string;
  status: GameStatus;
  problem_index: number | null;
  winner_id: string | null;
  created_at: string;
}

export interface PlayerRow {
  id: string;
  room_code: string;
  player_id: string;
  player_name: string;
  is_ready: boolean;
  code: string;
  language: Language;
  joined_at: string;
}

export interface ChatRow {
  id: string;
  room_code: string;
  sender_name: string;
  text: string;
  created_at: string;
}

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function createRoom(playerName: string, playerId: string): Promise<string> {
  const code = generateRoomCode();
  const { error: roomError } = await supabase.from('rooms').insert({ code });
  if (roomError) throw new Error(roomError.message);

  const { error: playerError } = await supabase.from('players').insert({
    room_code: code,
    player_id: playerId,
    player_name: playerName,
  });
  if (playerError) throw new Error(playerError.message);

  return code;
}

export async function joinRoom(
  roomCode: string,
  playerName: string,
  playerId: string
): Promise<void> {
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', roomCode)
    .maybeSingle();

  if (roomError || !room) throw new Error('Room not found');
  if (room.status !== 'waiting') throw new Error('Game already in progress');

  const { data: existingPlayers } = await supabase
    .from('players')
    .select('player_id')
    .eq('room_code', roomCode);

  if ((existingPlayers?.length ?? 0) >= 2) throw new Error('Room is full');

  const alreadyIn = existingPlayers?.find((p) => p.player_id === playerId);
  if (alreadyIn) return;

  const { error: playerError } = await supabase.from('players').insert({
    room_code: roomCode,
    player_id: playerId,
    player_name: playerName,
  });
  if (playerError) throw new Error(playerError.message);
}

export async function setReady(roomCode: string, playerId: string): Promise<void> {
  await supabase
    .from('players')
    .update({ is_ready: true })
    .eq('room_code', roomCode)
    .eq('player_id', playerId);

  const { data: players } = await supabase
    .from('players')
    .select('*')
    .eq('room_code', roomCode);

  if (players && players.length === 2 && players.every((p) => p.is_ready)) {
    const problemIndex = Math.floor(Math.random() * problems.length);
    await supabase.from('rooms').update({ status: 'starting' }).eq('code', roomCode);
    // After 3.5s transition to playing so both clients see the countdown
    setTimeout(async () => {
      await supabase
        .from('rooms')
        .update({ status: 'playing', problem_index: problemIndex })
        .eq('code', roomCode);
    }, 3500);
  }
}

export async function updateCode(
  roomCode: string,
  playerId: string,
  code: string,
  language: Language
): Promise<void> {
  await supabase
    .from('players')
    .update({ code, language })
    .eq('room_code', roomCode)
    .eq('player_id', playerId);
}

export async function sendChatMessage(
  roomCode: string,
  senderName: string,
  text: string
): Promise<void> {
  await supabase.from('chat_messages').insert({ room_code: roomCode, sender_name: senderName, text });
}

export interface TestResult {
  passed: boolean;
  input: unknown[];
  expected: unknown;
  got: unknown;
  error?: string;
}

export function runTestCases(
  code: string,
  language: Language,
  problemIndex: number
): { results: TestResult[]; allPassed: boolean } {
  const problem = problems[problemIndex];
  const results: TestResult[] = [];
  let allPassed = true;

  if (language === 'javascript') {
    let fn: ((...args: unknown[]) => unknown) | null = null;
    try {
      fn = new Function('return ' + code)() as (...args: unknown[]) => unknown;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      for (const tc of problem.testCases) {
        results.push({ passed: false, input: tc.input, expected: tc.expected, got: msg, error: msg });
      }
      return { results, allPassed: false };
    }

    for (const tc of problem.testCases) {
      try {
        const got = fn!(...tc.input);
        const passed = JSON.stringify(got) === JSON.stringify(tc.expected);
        if (!passed) allPassed = false;
        results.push({ passed, input: tc.input, expected: tc.expected, got });
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        allPassed = false;
        results.push({ passed: false, input: tc.input, expected: tc.expected, got: msg, error: msg });
      }
    }
  } else {
    allPassed = false;
    const note = `${language === 'python' ? 'Python' : 'C++'} execution not available in demo`;
    for (const tc of problem.testCases) {
      results.push({ passed: false, input: tc.input, expected: tc.expected, got: note, error: note });
    }
  }

  return { results, allPassed };
}

export async function submitCode(
  roomCode: string,
  playerId: string,
  code: string,
  language: Language,
  problemIndex: number
): Promise<{ results: TestResult[]; allPassed: boolean }> {
  const result = runTestCases(code, language, problemIndex);
  if (result.allPassed) {
    await supabase
      .from('rooms')
      .update({ status: 'finished', winner_id: playerId })
      .eq('code', roomCode)
      .eq('status', 'playing');
  }
  return result;
}

export async function getRoomWithPlayers(
  roomCode: string
): Promise<{ room: RoomRow; players: PlayerRow[] } | null> {
  const { data: room } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', roomCode)
    .maybeSingle();
  if (!room) return null;

  const { data: players } = await supabase
    .from('players')
    .select('*')
    .eq('room_code', roomCode);

  return { room: room as RoomRow, players: (players ?? []) as PlayerRow[] };
}

export async function leaveRoom(roomCode: string, playerId: string): Promise<void> {
  await supabase
    .from('players')
    .delete()
    .eq('room_code', roomCode)
    .eq('player_id', playerId);
}
