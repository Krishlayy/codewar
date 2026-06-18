export interface PlayerStats {
  playerId: string;
  playerName: string;
  elo: number;
  wins: number;
  losses: number;
  totalMatches: number;
}

export const DEFAULT_ELO = 1200;
export const K_FACTOR = 32;

export function getLocalStats(): PlayerStats {
  const playerId = localStorage.getItem('codewar_playerId') || generatePlayerId();
  const playerName = localStorage.getItem('codewar_playerName') || 'Player';
  if (!localStorage.getItem('codewar_playerId')) {
    localStorage.setItem('codewar_playerId', playerId);
  }
  return {
    playerId,
    playerName,
    elo: parseInt(localStorage.getItem('codewar_elo') || String(DEFAULT_ELO)),
    wins: parseInt(localStorage.getItem('codewar_wins') || '0'),
    losses: parseInt(localStorage.getItem('codewar_losses') || '0'),
    totalMatches: parseInt(localStorage.getItem('codewar_totalMatches') || '0'),
  };
}

export function saveStats(stats: PlayerStats) {
  localStorage.setItem('codewar_playerId', stats.playerId);
  localStorage.setItem('codewar_playerName', stats.playerName);
  localStorage.setItem('codewar_elo', String(stats.elo));
  localStorage.setItem('codewar_wins', String(stats.wins));
  localStorage.setItem('codewar_losses', String(stats.losses));
  localStorage.setItem('codewar_totalMatches', String(stats.totalMatches));
}

export function generatePlayerId(): string {
  return 'player_' + Math.random().toString(36).substring(2, 11);
}

export function calculateEloChange(winnerElo: number, loserElo: number): number {
  const expectedWinner = 1 / (1 + Math.pow(10, (loserElo - winnerElo) / 400));
  return Math.round(K_FACTOR * (1 - expectedWinner));
}

export function updateElo(winnerId: string, loserId: string, allPlayers: PlayerStats[]): PlayerStats[] {
  const winner = allPlayers.find(p => p.playerId === winnerId);
  const loser = allPlayers.find(p => p.playerId === loserId);
  if (!winner || !loser) return allPlayers;

  const change = calculateEloChange(winner.elo, loser.elo);
  const newWinner = { ...winner, elo: winner.elo + change, wins: winner.wins + 1, totalMatches: winner.totalMatches + 1 };
  const newLoser = { ...loser, elo: Math.max(100, loser.elo - change), losses: loser.losses + 1, totalMatches: loser.totalMatches + 1 };

  return allPlayers.map(p => {
    if (p.playerId === winnerId) return newWinner;
    if (p.playerId === loserId) return newLoser;
    return p;
  });
}

export function getLeaderboard(): PlayerStats[] {
  const raw = localStorage.getItem('codewar_leaderboard');
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveLeaderboard(players: PlayerStats[]) {
  localStorage.setItem('codewar_leaderboard', JSON.stringify(players));
}

export function addPlayerToLeaderboard(stats: PlayerStats) {
  const leaderboard = getLeaderboard();
  const existing = leaderboard.findIndex(p => p.playerId === stats.playerId);
  if (existing >= 0) {
    leaderboard[existing] = stats;
  } else {
    leaderboard.push(stats);
  }
  leaderboard.sort((a, b) => b.elo - a.elo);
  saveLeaderboard(leaderboard);
}

export function getWinRate(stats: PlayerStats): number {
  if (stats.totalMatches === 0) return 0;
  return Math.round((stats.wins / stats.totalMatches) * 100);
}
