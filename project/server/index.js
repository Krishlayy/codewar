import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { problems, getRandomProblem } from './problems.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

app.use(express.static('dist'));

app.get('*', (req, res) => {
  res.sendFile('dist/index.html', { root: process.cwd() });
});

const rooms = new Map();
const playerRooms = new Map();
const connectedSockets = new Map();

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function runTestCases(code, language, problem) {
  const results = [];
  let allPassed = true;

  try {
    if (language === 'javascript') {
      const fn = new Function('return ' + code)();
      for (const tc of problem.testCases) {
        try {
          const result = fn(...tc.input);
          const passed = JSON.stringify(result) === JSON.stringify(tc.expected);
          if (!passed) allPassed = false;
          results.push({ passed, input: tc.input, expected: tc.expected, got: result });
        } catch (e) {
          allPassed = false;
          results.push({ passed: false, input: tc.input, expected: tc.expected, got: e.message, error: e.message });
        }
      }
    } else if (language === 'python') {
      for (const tc of problem.testCases) {
        results.push({ passed: false, input: tc.input, expected: tc.expected, got: 'Python execution not available in demo', error: 'Python execution not available in demo' });
      }
      allPassed = false;
    } else if (language === 'cpp') {
      for (const tc of problem.testCases) {
        results.push({ passed: false, input: tc.input, expected: tc.expected, got: 'C++ execution not available in demo', error: 'C++ execution not available in demo' });
      }
      allPassed = false;
    }
  } catch (e) {
    allPassed = false;
    for (const tc of problem.testCases) {
      results.push({ passed: false, input: tc.input, expected: tc.expected, got: e.message, error: e.message });
    }
  }

  return { results, allPassed };
}

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  connectedSockets.set(socket.id, socket);

  socket.on('createRoom', ({ playerName, playerId }) => {
    const roomCode = generateRoomCode();
    const room = {
      code: roomCode,
      players: [{ id: socket.id, name: playerName, playerId, ready: false, code: '', language: 'javascript' }],
      problem: null,
      status: 'waiting',
      messages: [],
      winner: null,
      countdown: null
    };
    rooms.set(roomCode, room);
    playerRooms.set(socket.id, roomCode);
    socket.join(roomCode);
    socket.emit('roomCreated', { roomCode, room });
  });

  socket.on('joinRoom', ({ roomCode, playerName, playerId }) => {
    const room = rooms.get(roomCode);
    if (!room) {
      socket.emit('error', { message: 'Room not found' });
      return;
    }
    if (room.players.length >= 2) {
      socket.emit('error', { message: 'Room is full' });
      return;
    }
    if (room.status !== 'waiting') {
      socket.emit('error', { message: 'Game already in progress' });
      return;
    }

    room.players.push({ id: socket.id, name: playerName, playerId, ready: false, code: '', language: 'javascript' });
    playerRooms.set(socket.id, roomCode);
    socket.join(roomCode);
    io.to(roomCode).emit('playerJoined', { room });
  });

  socket.on('playerReady', ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (player) player.ready = true;

    if (room.players.length === 2 && room.players.every(p => p.ready)) {
      room.status = 'starting';
      io.to(roomCode).emit('gameStarting', { room });

      let count = 3;
      room.countdown = setInterval(() => {
        io.to(roomCode).emit('countdown', { count });
        count--;
        if (count < 0) {
          clearInterval(room.countdown);
          room.status = 'playing';
          room.problem = getRandomProblem();
          io.to(roomCode).emit('gameStarted', { room, problem: room.problem });
        }
      }, 1000);
    } else {
      io.to(roomCode).emit('playerReady', { room });
    }
  });

  socket.on('codeChange', ({ roomCode, code, language }) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (player) {
      player.code = code;
      player.language = language;
    }
    const opponent = room.players.find(p => p.id !== socket.id);
    if (opponent) {
      const opponentSocket = connectedSockets.get(opponent.id);
      if (opponentSocket) {
        opponentSocket.emit('opponentCode', { code, language });
      }
    }
  });

  socket.on('runCode', ({ roomCode, code, language }) => {
    const room = rooms.get(roomCode);
    if (!room || !room.problem) return;
    const result = runTestCases(code, language, room.problem);
    socket.emit('runResult', result);
  });

  socket.on('submitCode', ({ roomCode, code, language }) => {
    const room = rooms.get(roomCode);
    if (!room || !room.problem || room.status === 'finished') return;
    const result = runTestCases(code, language, room.problem);
    if (result.allPassed) {
      room.status = 'finished';
      room.winner = socket.id;
      const player = room.players.find(p => p.id === socket.id);
      io.to(roomCode).emit('gameFinished', { winnerId: socket.id, winnerName: player?.name || 'Unknown', result });
    } else {
      socket.emit('submitResult', { ...result, allPassed: false });
    }
  });

  socket.on('sendMessage', ({ roomCode, message }) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    const msg = { sender: player?.name || 'Unknown', text: message, timestamp: Date.now() };
    room.messages.push(msg);
    io.to(roomCode).emit('newMessage', msg);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    connectedSockets.delete(socket.id);
    const roomCode = playerRooms.get(socket.id);
    if (roomCode) {
      const room = rooms.get(roomCode);
      if (room) {
        room.players = room.players.filter(p => p.id !== socket.id);
        if (room.players.length === 0) {
          if (room.countdown) clearInterval(room.countdown);
          rooms.delete(roomCode);
        } else {
          io.to(roomCode).emit('playerLeft', { room });
        }
      }
      playerRooms.delete(socket.id);
    }
  });
});

const PORT = 3001;
httpServer.listen(PORT, () => {
  console.log(`CodeWar server running on port ${PORT}`);
});
