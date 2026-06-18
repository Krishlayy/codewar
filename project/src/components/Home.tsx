import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLocalStats, saveStats, getLeaderboard, getWinRate, type PlayerStats } from '../lib/elo';
import { createRoom, joinRoom } from '../lib/game';
import { Trophy, Swords, Shield, Zap, TrendingUp, Users, Copy, Check } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedStats = getLocalStats();
    setStats(savedStats);
    if (savedStats.playerName && savedStats.playerName !== 'Player') {
      setPlayerName(savedStats.playerName);
    }
  }, []);

  const persistName = (name: string) => {
    const savedStats = getLocalStats();
    savedStats.playerName = name;
    saveStats(savedStats);
    setStats(savedStats);
    return savedStats;
  };

  const handleCreateRoom = async () => {
    if (!playerName.trim()) { setError('Please enter your name'); return; }
    setLoading(true);
    setError('');
    try {
      const saved = persistName(playerName.trim());
      const code = await createRoom(saved.playerName, saved.playerId);
      navigate(`/room/${code}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!playerName.trim()) { setError('Please enter your name'); return; }
    if (!roomCode.trim()) { setError('Please enter a room code'); return; }
    setLoading(true);
    setError('');
    try {
      const saved = persistName(playerName.trim());
      await joinRoom(roomCode.trim().toUpperCase(), saved.playerName, saved.playerId);
      navigate(`/room/${roomCode.trim().toUpperCase()}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to join room');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (stats?.playerId) {
      navigator.clipboard.writeText(stats.playerId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-codewar-bg text-codewar-text">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Swords className="w-10 h-10 text-codewar-accent" />
            <h1 className="text-5xl font-extrabold tracking-tight glow-text">CodeWar</h1>
          </div>
          <p className="text-codewar-textDim text-lg max-w-xl mx-auto">
            Battle your friends in real-time coding challenges. Solve DSA problems faster than your opponent.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="card-glow bg-codewar-card rounded-2xl p-6">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Zap className="w-5 h-5 text-codewar-accent" />
                Start a Battle
              </h2>
              {error && (
                <div className="mb-4 p-3 bg-codewar-danger/10 border border-codewar-danger/30 rounded-lg text-codewar-danger text-sm animate-shake">
                  {error}
                </div>
              )}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-codewar-textDim mb-1">Your Name</label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => { setPlayerName(e.target.value); setError(''); }}
                    placeholder="Enter your warrior name"
                    className="input-dark w-full px-4 py-3 rounded-lg"
                    maxLength={20}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleCreateRoom}
                    disabled={loading}
                    className="btn-primary flex-1 px-6 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Shield className="w-5 h-5" />
                    Create Room
                  </button>
                  <div className="flex-1 flex gap-2">
                    <input
                      type="text"
                      value={roomCode}
                      onChange={(e) => { setRoomCode(e.target.value.toUpperCase()); setError(''); }}
                      placeholder="Room Code"
                      className="input-dark flex-1 px-4 py-3 rounded-lg font-mono uppercase"
                      maxLength={6}
                    />
                    <button
                      onClick={handleJoinRoom}
                      disabled={loading}
                      className="btn-secondary px-6 py-3 rounded-lg font-semibold flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <Users className="w-5 h-5" />
                      Join
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="card-glow bg-codewar-card rounded-2xl p-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-codewar-accent" />
                How It Works
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-codewar-bg rounded-xl">
                  <div className="w-12 h-12 bg-codewar-accent/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Users className="w-6 h-6 text-codewar-accent" />
                  </div>
                  <h3 className="font-semibold text-sm mb-1">1. Join Room</h3>
                  <p className="text-xs text-codewar-textDim">Create or join a room with a 6-char code</p>
                </div>
                <div className="text-center p-4 bg-codewar-bg rounded-xl">
                  <div className="w-12 h-12 bg-codewar-accent/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Zap className="w-6 h-6 text-codewar-accent" />
                  </div>
                  <h3 className="font-semibold text-sm mb-1">2. Solve It</h3>
                  <p className="text-xs text-codewar-textDim">Both get the same DSA problem, race to solve</p>
                </div>
                <div className="text-center p-4 bg-codewar-bg rounded-xl">
                  <div className="w-12 h-12 bg-codewar-accent/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Trophy className="w-6 h-6 text-codewar-accent" />
                  </div>
                  <h3 className="font-semibold text-sm mb-1">3. Win ELO</h3>
                  <p className="text-xs text-codewar-textDim">First to pass all test cases wins ELO points</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {stats && (
              <div className="card-glow bg-codewar-card rounded-2xl p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-codewar-accent" />
                  Profile
                </h2>
                <div className="text-center mb-4">
                  <div className="w-20 h-20 bg-codewar-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-3 border-2 border-codewar-accent/30">
                    <span className="text-3xl font-bold text-codewar-accent">{stats.playerName?.charAt(0).toUpperCase() || '?'}</span>
                  </div>
                  <h3 className="font-bold text-lg">{stats.playerName || 'Player'}</h3>
                  <div className="flex items-center justify-center gap-1 mt-1 text-xs text-codewar-textDim">
                    <span className="font-mono">{stats.playerId.slice(0, 12)}...</span>
                    <button onClick={handleCopy} className="p-1 hover:text-codewar-accent transition-colors">
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-codewar-bg rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold text-codewar-accent">{stats.elo}</div>
                    <div className="text-xs text-codewar-textDim">ELO Rating</div>
                  </div>
                  <div className="bg-codewar-bg rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold text-codewar-info">{getWinRate(stats)}%</div>
                    <div className="text-xs text-codewar-textDim">Win Rate</div>
                  </div>
                  <div className="bg-codewar-bg rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold text-codewar-accent">{stats.wins}</div>
                    <div className="text-xs text-codewar-textDim">Wins</div>
                  </div>
                  <div className="bg-codewar-bg rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold text-codewar-danger">{stats.losses}</div>
                    <div className="text-xs text-codewar-textDim">Losses</div>
                  </div>
                </div>
                <div className="bg-codewar-bg rounded-xl p-3 text-center">
                  <div className="text-sm text-codewar-textDim">Total Matches</div>
                  <div className="text-xl font-bold">{stats.totalMatches}</div>
                </div>
              </div>
            )}

            <button
              onClick={() => navigate('/leaderboard')}
              className="card-glow w-full bg-codewar-card rounded-2xl p-6 text-left hover:bg-codewar-border/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-codewar-warning" />
                  <span className="font-bold">Leaderboard</span>
                </div>
                <div className="text-xs text-codewar-textDim">
                  {getLeaderboard().length} players
                </div>
              </div>
              <p className="text-sm text-codewar-textDim mt-2">See the top ranked warriors</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
