import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { cpp } from '@codemirror/lang-cpp';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { supabase } from '../lib/supabase';
import { problems } from '../lib/problems';
import {
  setReady,
  updateCode,
  sendChatMessage,
  runTestCases,
  submitCode,
  leaveRoom,
  getRoomWithPlayers,
  type RoomRow,
  type PlayerRow,
  type ChatRow,
} from '../lib/game';
import { getLocalStats, saveStats, addPlayerToLeaderboard, getLeaderboard, calculateEloChange } from '../lib/elo';
import type { Language, TestResult } from '../lib/types';
import {
  Swords, CheckCircle, XCircle, Play, Send, Users, ArrowLeft, Clock,
  MessageSquare, ChevronRight, Loader2, Trophy, Code2,
} from 'lucide-react';
import WinnerScreen from './WinnerScreen';

const langMap: Record<Language, ReturnType<typeof javascript>> = {
  javascript: javascript(),
  python: python(),
  cpp: cpp(),
};

const langLabel: Record<Language, string> = {
  javascript: 'JavaScript',
  python: 'Python',
  cpp: 'C++',
};

export default function GameRoom() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const myStats = getLocalStats();

  const [room, setRoom] = useState<RoomRow | null>(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [messages, setMessages] = useState<ChatRow[]>([]);
  const [myCode, setMyCode] = useState('');
  const [language, setLanguage] = useState<Language>('javascript');
  const [isReady, setIsReadyState] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showCountdown, setShowCountdown] = useState(false);
  const [testResults, setTestResults] = useState<TestResult[] | null>(null);
  const [runLoading, setRunLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitResultData, setSubmitResultData] = useState<{ results: TestResult[]; allPassed: boolean } | null>(null);
  const [showSubmitResult, setShowSubmitResult] = useState(false);
  const [winner, setWinner] = useState<{ winnerId: string; winnerName: string; eloChange: number } | null>(null);
  const [error, setError] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [opponentName, setOpponentName] = useState('');

  const chatRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevStatusRef = useRef<string>('');
  const winnerHandledRef = useRef(false);

  const me = players.find((p) => p.player_id === myStats.playerId);
  const opponent = players.find((p) => p.player_id !== myStats.playerId);
  const problem = room?.problem_index != null ? problems[room.problem_index] : null;

  // Load initial state
  useEffect(() => {
    if (!roomCode) return;
    getRoomWithPlayers(roomCode).then((data) => {
      if (!data) { navigate('/'); return; }
      setRoom(data.room);
      setPlayers(data.players);
    });

    supabase
      .from('chat_messages')
      .select('*')
      .eq('room_code', roomCode)
      .order('created_at', { ascending: true })
      .then(({ data }) => { if (data) setMessages(data as ChatRow[]); });
  }, [roomCode, navigate]);

  // Set default code when problem loads
  useEffect(() => {
    if (problem && !myCode) {
      setMyCode(problem.defaultCode[language] || '');
    }
  }, [problem, language, myCode]);

  useEffect(() => {
    if (problem && myCode) {
      const defaultForLang = problem.defaultCode[language] || '';
      const defaultForOtherLangs = Object.values(problem.defaultCode);
      if (defaultForOtherLangs.includes(myCode) && myCode !== defaultForLang) {
        setMyCode(defaultForLang);
      }
    }
  }, [language, problem, myCode]);

  // Subscribe to real-time changes
  useEffect(() => {
    if (!roomCode) return;

    const roomSub = supabase
      .channel(`room:${roomCode}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `code=eq.${roomCode}` },
        (payload) => { setRoom(payload.new as RoomRow); })
      .subscribe();

    const playersSub = supabase
      .channel(`players:${roomCode}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `room_code=eq.${roomCode}` },
        async () => {
          const { data } = await supabase.from('players').select('*').eq('room_code', roomCode);
          if (data) setPlayers(data as PlayerRow[]);
        })
      .subscribe();

    const chatSub = supabase
      .channel(`chat:${roomCode}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room_code=eq.${roomCode}` },
        (payload) => { setMessages((prev) => [...prev, payload.new as ChatRow]); })
      .subscribe();

    return () => {
      supabase.removeChannel(roomSub);
      supabase.removeChannel(playersSub);
      supabase.removeChannel(chatSub);
    };
  }, [roomCode]);

  // React to room status changes
  useEffect(() => {
    if (!room) return;
    const prev = prevStatusRef.current;
    const curr = room.status;

    if (prev === curr) return;
    prevStatusRef.current = curr;

    if (curr === 'starting' && prev === 'waiting') {
      setShowCountdown(true);
      setCountdown(3);
      let count = 3;
      countdownRef.current = setInterval(() => {
        count--;
        if (count < 0) {
          clearInterval(countdownRef.current!);
          setShowCountdown(false);
          setCountdown(null);
        } else {
          setCountdown(count);
        }
      }, 1000);
    }

    if (curr === 'playing') {
      setShowCountdown(false);
      setCountdown(null);
      if (countdownRef.current) clearInterval(countdownRef.current);
      setElapsed(0);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    }

    if (curr === 'finished' && !winnerHandledRef.current) {
      winnerHandledRef.current = true;
      if (timerRef.current) clearInterval(timerRef.current);
      if (room.winner_id) {
        const winnerId = room.winner_id;
        // Determine winner name from players list
        setPlayers((currentPlayers) => {
          const winnerPlayer = currentPlayers.find((p) => p.player_id === winnerId);
          const winnerName = winnerPlayer?.player_name || 'Opponent';
          const oppPlayer = currentPlayers.find((p) => p.player_id !== myStats.playerId);

          const oppStats = getLeaderboard().find((p) => p.playerId === oppPlayer?.player_id) || {
            playerId: oppPlayer?.player_id || '',
            playerName: oppPlayer?.player_name || '',
            elo: 1200, wins: 0, losses: 0, totalMatches: 0,
          };

          const isWin = winnerId === myStats.playerId;
          let change: number;
          let newElo: number;
          if (isWin) {
            change = calculateEloChange(myStats.elo, oppStats.elo);
            newElo = myStats.elo + change;
          } else {
            change = -calculateEloChange(oppStats.elo, myStats.elo);
            newElo = Math.max(100, myStats.elo + change);
          }

          const updatedStats = {
            ...myStats,
            elo: newElo,
            wins: isWin ? myStats.wins + 1 : myStats.wins,
            losses: !isWin ? myStats.losses + 1 : myStats.losses,
            totalMatches: myStats.totalMatches + 1,
          };
          saveStats(updatedStats);
          addPlayerToLeaderboard(updatedStats);

          setOpponentName(oppPlayer?.player_name || 'Opponent');
          setWinner({ winnerId, winnerName, eloChange: change });
          return currentPlayers;
        });
      }
    }
  }, [room, myStats]);

  // Scroll chat to bottom
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const handleReady = async () => {
    if (!roomCode) return;
    setIsReadyState(true);
    await setReady(roomCode, myStats.playerId);
  };

  const handleCodeChange = useCallback(
    (value: string) => {
      setMyCode(value);
      if (roomCode) updateCode(roomCode, myStats.playerId, value, language);
    },
    [roomCode, myStats.playerId, language]
  );

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    if (roomCode) updateCode(roomCode, myStats.playerId, myCode, lang);
  };

  const handleRun = () => {
    if (room?.problem_index == null) return;
    setRunLoading(true);
    setTestResults(null);
    setShowSubmitResult(false);
    setTimeout(() => {
      const result = runTestCases(myCode, language, room.problem_index!);
      setTestResults(result.results as TestResult[]);
      setRunLoading(false);
    }, 100);
  };

  const handleSubmit = async () => {
    if (!roomCode || room?.problem_index == null) return;
    setSubmitLoading(true);
    setShowSubmitResult(false);
    const result = await submitCode(roomCode, myStats.playerId, myCode, language, room.problem_index);
    setSubmitResultData(result as { results: TestResult[]; allPassed: boolean });
    setShowSubmitResult(true);
    setSubmitLoading(false);
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || !roomCode) return;
    const name = me?.player_name || myStats.playerName || 'You';
    await sendChatMessage(roomCode, name, chatInput.trim());
    setChatInput('');
  };

  const handleLeave = async () => {
    if (roomCode) await leaveRoom(roomCode, myStats.playerId);
    navigate('/');
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (winner) {
    return (
      <WinnerScreen
        isWinner={winner.winnerId === myStats.playerId}
        winnerName={winner.winnerName}
        eloChange={winner.eloChange}
        myElo={myStats.elo + winner.eloChange}
        opponentName={opponentName}
        onBack={() => navigate('/')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-codewar-bg text-codewar-text">
      {showCountdown && countdown !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="animate-countdown text-center">
            <div className="text-8xl font-extrabold text-codewar-accent glow-text">
              {countdown === 0 ? 'GO!' : countdown}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col h-screen">
        <header className="bg-codewar-card border-b border-codewar-border px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={handleLeave} className="btn-secondary px-3 py-1.5 rounded-lg text-sm flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" />
              Leave
            </button>
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-codewar-accent" />
              <span className="font-bold text-lg">CodeWar</span>
            </div>
            <div className="bg-codewar-bg px-3 py-1 rounded-lg font-mono text-sm text-codewar-accent border border-codewar-border">
              {roomCode}
            </div>
          </div>
          <div className="flex items-center gap-4">
            {room?.status === 'playing' && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-codewar-accent" />
                <span className="font-mono font-bold">{formatTime(elapsed)}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-codewar-textDim" />
              <span className="text-sm text-codewar-textDim">{players.length}/2</span>
            </div>
          </div>
        </header>

        {error && (
          <div className="bg-codewar-danger/10 border-b border-codewar-danger/30 px-4 py-2 text-codewar-danger text-sm flex items-center justify-between">
            {error}
            <button onClick={() => setError('')} className="text-codewar-danger hover:opacity-70">
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Waiting lobby */}
        {(!room || room.status === 'waiting' || room.status === 'starting') && !showCountdown && (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="card-glow bg-codewar-card rounded-2xl p-8 max-w-md w-full text-center">
              <div className="w-16 h-16 bg-codewar-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-codewar-accent" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Waiting for opponent</h2>
              <p className="text-codewar-textDim mb-6">Share this code with your friend to battle!</p>
              <div className="bg-codewar-bg border border-codewar-border rounded-xl p-4 mb-6">
                <div className="font-mono text-3xl font-bold text-codewar-accent tracking-wider">{roomCode}</div>
              </div>
              <div className="space-y-3 mb-6">
                {players.map((p) => (
                  <div key={p.player_id} className="flex items-center gap-3 bg-codewar-bg rounded-lg p-3">
                    <div className="w-8 h-8 bg-codewar-accent/20 rounded-lg flex items-center justify-center">
                      <span className="text-sm font-bold text-codewar-accent">{p.player_name.charAt(0)}</span>
                    </div>
                    <span className="font-medium">{p.player_name}</span>
                    {p.is_ready ? (
                      <span className="ml-auto text-codewar-accent text-sm flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" /> Ready
                      </span>
                    ) : (
                      <span className="ml-auto text-codewar-textDim text-sm">Waiting...</span>
                    )}
                  </div>
                ))}
                {Array.from({ length: 2 - players.length }).map((_, i) => (
                  <div key={`empty-${i}`} className="flex items-center gap-3 bg-codewar-bg/50 rounded-lg p-3 border border-dashed border-codewar-border">
                    <div className="w-8 h-8 bg-codewar-border rounded-lg" />
                    <span className="text-codewar-textDim text-sm">Waiting for player...</span>
                  </div>
                ))}
              </div>
              <button
                onClick={handleReady}
                disabled={isReady || players.length < 2}
                className={`btn-primary w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 ${
                  isReady || players.length < 2 ? 'opacity-60 cursor-not-allowed' : ''
                }`}
              >
                {isReady ? (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Waiting for opponent...
                  </>
                ) : players.length < 2 ? (
                  <>
                    <Users className="w-5 h-5" />
                    Waiting for 2nd player...
                  </>
                ) : (
                  <>
                    <Swords className="w-5 h-5" />
                    I'm Ready!
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Playing state */}
        {room?.status === 'playing' && problem && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Problem header */}
            <div className="bg-codewar-card border-b border-codewar-border px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <h2 className="font-bold text-lg">{problem.title}</h2>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                    problem.difficulty === 'Easy' ? 'bg-codewar-accent/10 text-codewar-accent' :
                    problem.difficulty === 'Medium' ? 'bg-codewar-warning/10 text-codewar-warning' :
                    'bg-codewar-danger/10 text-codewar-danger'
                  }`}>
                    {problem.difficulty}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-codewar-bg rounded-lg px-3 py-1.5 border border-codewar-border">
                  <div className="w-2 h-2 bg-codewar-accent rounded-full animate-pulse" />
                  <span className="text-xs text-codewar-textDim">{me?.player_name || 'You'}</span>
                  <span className="text-xs text-codewar-textDim">vs</span>
                  <span className="text-xs text-codewar-textDim">{opponent?.player_name || 'Opponent'}</span>
                </div>
              </div>
              <p className="text-sm text-codewar-textDim leading-relaxed">{problem.description}</p>
              {problem.examples.length > 0 && (
                <div className="mt-3 space-y-2">
                  <div className="text-xs font-semibold text-codewar-textDim uppercase">Examples</div>
                  <div className="flex gap-2 overflow-x-auto">
                    {problem.examples.slice(0, 2).map((ex, i) => (
                      <div key={i} className="bg-codewar-bg rounded-lg p-3 min-w-[300px] border border-codewar-border text-sm">
                        <div className="text-codewar-textDim mb-1">{ex.input}</div>
                        <div className="flex items-center gap-2 text-codewar-accent">
                          <ChevronRight className="w-4 h-4" />
                          <span className="font-mono">{ex.output}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Editors */}
            <div className="flex-1 flex overflow-hidden">
              {/* My editor */}
              <div className="flex-1 flex flex-col border-r border-codewar-border">
                <div className="flex items-center justify-between bg-codewar-bg px-4 py-2 border-b border-codewar-border">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-codewar-accent" />
                    <span className="text-sm font-medium">Your Editor</span>
                  </div>
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value as Language)}
                    className="bg-codewar-card border border-codewar-border rounded-lg px-3 py-1 text-sm text-codewar-text focus:outline-none focus:border-codewar-accent"
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="python">Python</option>
                    <option value="cpp">C++</option>
                  </select>
                </div>
                <div className="flex-1 overflow-hidden">
                  <CodeMirror
                    value={myCode}
                    height="100%"
                    theme={vscodeDark}
                    extensions={[langMap[language]]}
                    onChange={handleCodeChange}
                    className="h-full"
                    basicSetup={{ lineNumbers: true, highlightActiveLineGutter: true, highlightActiveLine: true, foldGutter: false }}
                  />
                </div>
              </div>

              {/* Opponent editor */}
              <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between bg-codewar-bg px-4 py-2 border-b border-codewar-border">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-codewar-danger rounded-full animate-pulse" />
                    <span className="text-sm font-medium">{opponent?.player_name || 'Opponent'}'s Editor</span>
                    <span className="text-xs text-codewar-textDim">
                      ({langLabel[(opponent?.language as Language) || 'javascript']})
                    </span>
                  </div>
                </div>
                <div className="flex-1 overflow-hidden">
                  <CodeMirror
                    value={opponent?.code || ''}
                    height="100%"
                    theme={vscodeDark}
                    extensions={[langMap[(opponent?.language as Language) || 'javascript']]}
                    editable={false}
                    className="h-full opacity-70"
                    basicSetup={{ lineNumbers: true, highlightActiveLineGutter: false, highlightActiveLine: false, foldGutter: false }}
                  />
                </div>
              </div>
            </div>

            {/* Bottom bar */}
            <div className="flex border-t border-codewar-border" style={{ minHeight: '200px', maxHeight: '240px' }}>
              {/* Chat */}
              <div className="flex-1 flex flex-col border-r border-codewar-border">
                <div className="flex items-center gap-2 bg-codewar-bg px-4 py-2 border-b border-codewar-border">
                  <MessageSquare className="w-4 h-4 text-codewar-accent" />
                  <span className="text-sm font-medium">Trash Talk</span>
                </div>
                <div ref={chatRef} className="flex-1 overflow-y-auto p-3 space-y-2">
                  {messages.length === 0 && (
                    <div className="text-center text-sm text-codewar-textDim py-4">
                      Send a message to taunt your opponent!
                    </div>
                  )}
                  {messages.map((msg) => (
                    <div key={msg.id} className="trash-talk-enter">
                      <div className={`flex items-start gap-2 ${msg.sender_name === (me?.player_name) ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                          msg.sender_name === me?.player_name ? 'bg-codewar-accent/20 text-codewar-accent' : 'bg-codewar-danger/20 text-codewar-danger'
                        }`}>
                          {msg.sender_name.charAt(0)}
                        </div>
                        <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                          msg.sender_name === me?.player_name
                            ? 'bg-codewar-accent/10 text-codewar-text border border-codewar-accent/20'
                            : 'bg-codewar-bg text-codewar-text border border-codewar-border'
                        }`}>
                          <span className="font-semibold text-xs opacity-70">{msg.sender_name}</span>
                          <div>{msg.text}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 p-3 border-t border-codewar-border">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Send trash talk..."
                    className="input-dark flex-1 px-3 py-2 rounded-lg text-sm"
                    maxLength={100}
                  />
                  <button onClick={handleSendMessage} className="btn-primary px-3 py-2 rounded-lg">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Test results */}
              <div className="w-80 flex flex-col bg-codewar-card">
                <div className="flex items-center px-4 py-2 border-b border-codewar-border">
                  <Play className="w-4 h-4 text-codewar-accent mr-2" />
                  <span className="text-sm font-medium">Test Results</span>
                </div>
                <div className="flex-1 overflow-y-auto p-3">
                  {!testResults && !runLoading && !showSubmitResult && (
                    <div className="text-center text-sm text-codewar-textDim py-4">
                      Run your code to see test results
                    </div>
                  )}
                  {runLoading && (
                    <div className="flex items-center justify-center gap-2 py-4 text-codewar-textDim">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Running tests...
                    </div>
                  )}
                  {showSubmitResult && submitResultData && (
                    <div className="space-y-1">
                      <div className={`text-sm font-semibold mb-2 ${submitResultData.allPassed ? 'text-codewar-accent' : 'text-codewar-danger'}`}>
                        {submitResultData.allPassed ? 'All tests passed!' : 'Some tests failed. Keep trying!'}
                      </div>
                      {submitResultData.results.map((r, i) => (
                        <div key={i} className={`flex items-center gap-2 text-xs p-2 rounded ${r.passed ? 'bg-codewar-accent/5' : 'bg-codewar-danger/5'}`}>
                          {r.passed ? <CheckCircle className="w-3 h-3 text-codewar-accent flex-shrink-0" /> : <XCircle className="w-3 h-3 text-codewar-danger flex-shrink-0" />}
                          <span className={r.passed ? 'text-codewar-accent' : 'text-codewar-danger'}>Case {i + 1}</span>
                          {!r.passed && r.error && <span className="text-codewar-textDim ml-auto truncate max-w-[100px]">{r.error as string}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                  {testResults && !showSubmitResult && (
                    <div className="space-y-1">
                      {testResults.map((r, i) => (
                        <div key={i} className={`flex items-center gap-2 text-xs p-2 rounded ${r.passed ? 'bg-codewar-accent/5' : 'bg-codewar-danger/5'}`}>
                          {r.passed ? <CheckCircle className="w-3 h-3 text-codewar-accent flex-shrink-0" /> : <XCircle className="w-3 h-3 text-codewar-danger flex-shrink-0" />}
                          <span className={r.passed ? 'text-codewar-accent' : 'text-codewar-danger'}>Case {i + 1}</span>
                          {!r.passed && r.error && <span className="text-codewar-textDim ml-auto truncate max-w-[100px]">{r.error as string}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 p-3 border-t border-codewar-border">
                  <button
                    onClick={handleRun}
                    disabled={runLoading}
                    className="btn-secondary flex-1 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    {runLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    Run
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={submitLoading}
                    className="btn-primary flex-1 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    {submitLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trophy className="w-4 h-4" />}
                    Submit
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
