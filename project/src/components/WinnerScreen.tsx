import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Crown, ArrowUp, ArrowDown, Home, Star, Zap, Target } from 'lucide-react';

interface WinnerScreenProps {
  isWinner: boolean;
  winnerName: string;
  eloChange: number;
  myElo: number;
  opponentName: string;
  onBack: () => void;
}

export default function WinnerScreen({ isWinner, winnerName, eloChange, myElo, opponentName, onBack }: WinnerScreenProps) {
  const fired = useRef(false);
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      const duration = 3000;
      const end = Date.now() + duration;

      if (isWinner) {
        const frame = () => {
          confetti({
            particleCount: 3,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#00d4aa', '#f59e0b', '#ef4444', '#3b82f6', '#ffffff'],
          });
          confetti({
            particleCount: 3,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#00d4aa', '#f59e0b', '#ef4444', '#3b82f6', '#ffffff'],
          });
          if (Date.now() < end) {
            requestAnimationFrame(frame);
          }
        };
        frame();
      } else {
        confetti({
          particleCount: 20,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#4b5563', '#6b7280'],
          gravity: 1.5,
          scalar: 0.5,
        });
      }
    }

    const timer = setTimeout(() => setShowStats(true), 500);
    return () => clearTimeout(timer);
  }, [isWinner]);

  return (
    <div className="min-h-screen bg-codewar-bg text-codewar-text flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="card-glow bg-codewar-card rounded-3xl p-8 text-center overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-codewar-accent via-codewar-warning to-codewar-accent" />

          <div className={`w-24 h-24 rounded-3xl flex items-center justify-center mx-auto mb-6 ${
            isWinner ? 'bg-codewar-accent/10 animate-pulse-glow' : 'bg-codewar-textDim/10'
          }`}>
            {isWinner ? (
              <Crown className="w-12 h-12 text-codewar-accent" />
            ) : (
              <Trophy className="w-12 h-12 text-codewar-textDim" />
            )}
          </div>

          <h1 className={`text-4xl font-extrabold mb-2 ${isWinner ? 'text-codewar-accent glow-text' : 'text-codewar-textDim'}`}>
            {isWinner ? 'Victory!' : 'Defeat'}
          </h1>
          <p className="text-codewar-textDim text-lg mb-6">
            {isWinner
              ? `You defeated ${opponentName}!`
              : `${winnerName} won the battle!`}
          </p>

          <div className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-2xl mb-8 ${
            isWinner ? 'bg-codewar-accent/10 text-codewar-accent border border-codewar-accent/20' : 'bg-codewar-danger/10 text-codewar-danger border border-codewar-danger/20'
          }`}>
            {isWinner ? <ArrowUp className="w-6 h-6" /> : <ArrowDown className="w-6 h-6" />}
            {eloChange > 0 ? `+${eloChange}` : eloChange} ELO
          </div>

          {showStats && (
            <div className="space-y-3 mb-8 animate-slide-in">
              <div className="bg-codewar-bg rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-codewar-textDim">
                  <Star className="w-4 h-4" />
                  New Rating
                </div>
                <div className="font-bold text-xl font-mono">{myElo}</div>
              </div>
              <div className="bg-codewar-bg rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-codewar-textDim">
                  <Target className="w-4 h-4" />
                  Match Result
                </div>
                <div className={`font-bold text-sm ${isWinner ? 'text-codewar-accent' : 'text-codewar-danger'}`}>
                  {isWinner ? 'Win' : 'Loss'}
                </div>
              </div>
              <div className="bg-codewar-bg rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-codewar-textDim">
                  <Zap className="w-4 h-4" />
                  Opponent
                </div>
                <div className="font-bold text-sm">{opponentName}</div>
              </div>
            </div>
          )}

          <button onClick={onBack} className="btn-primary w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2">
            <Home className="w-5 h-5" />
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
