import { useNavigate } from 'react-router-dom';
import { getLeaderboard, getWinRate, type PlayerStats } from '../lib/elo';
import { Trophy, ArrowLeft, Crown, Medal, Star, TrendingUp, Target, Swords } from 'lucide-react';
import { useMemo } from 'react';

export default function Leaderboard() {
  const navigate = useNavigate();
  const leaderboard = useMemo(() => getLeaderboard().sort((a, b) => b.elo - a.elo), []);

  const getRankIcon = (rank: number) => {
    if (rank === 0) return <Crown className="w-5 h-5 text-codewar-warning" />;
    if (rank === 1) return <Medal className="w-5 h-5 text-codewar-textDim" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-codewar-accentDark" />;
    return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-codewar-textDim">{rank + 1}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 0) return 'bg-codewar-warning/5 border-codewar-warning/20';
    if (rank === 1) return 'bg-codewar-textDim/5 border-codewar-textDim/20';
    if (rank === 2) return 'bg-codewar-accent/5 border-codewar-accent/20';
    return 'bg-codewar-bg border-codewar-border';
  };

  return (
    <div className="min-h-screen bg-codewar-bg text-codewar-text">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <header className="mb-8">
          <button
            onClick={() => navigate('/')}
            className="btn-secondary px-4 py-2 rounded-lg text-sm flex items-center gap-2 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <Trophy className="w-8 h-8 text-codewar-warning" />
            <h1 className="text-3xl font-extrabold">Leaderboard</h1>
          </div>
          <p className="text-codewar-textDim mt-2">
            Top warriors ranked by ELO rating
          </p>
        </header>

        {leaderboard.length === 0 ? (
          <div className="card-glow bg-codewar-card rounded-2xl p-12 text-center">
            <div className="w-16 h-16 bg-codewar-bg rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-8 h-8 text-codewar-textDim" />
            </div>
            <h2 className="text-xl font-bold mb-2">No battles yet</h2>
            <p className="text-codewar-textDim mb-6">
              Play your first match to appear on the leaderboard!
            </p>
            <button
              onClick={() => navigate('/')}
              className="btn-primary px-6 py-3 rounded-lg font-semibold"
            >
              Start Battling
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((player, i) => (
              <div
                key={player.playerId}
                className={`card-glow rounded-xl p-4 border flex items-center gap-4 ${getRankBg(i)}`}
              >
                <div className="w-8 flex items-center justify-center">
                  {getRankIcon(i)}
                </div>
                <div className="w-10 h-10 bg-codewar-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-lg font-bold text-codewar-accent">{player.playerName.charAt(0).toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{player.playerName}</div>
                  <div className="flex items-center gap-3 text-xs text-codewar-textDim">
                    <span className="flex items-center gap-1">
                      <Swords className="w-3 h-3" />
                      {player.totalMatches} matches
                    </span>
                    <span className="flex items-center gap-1">
                      <Target className="w-3 h-3" />
                      {getWinRate(player)}% win rate
                    </span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-codewar-warning" />
                    <span className="font-bold text-xl font-mono">{player.elo}</span>
                  </div>
                  <div className="text-xs text-codewar-textDim">
                    {player.wins}W / {player.losses}L
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
