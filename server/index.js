const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { Game, PHASES } = require('./Game');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.static(path.join(__dirname, '../dist')));

const games = new Map();      // roomId   -> Game
const playerRooms = new Map(); // socketId -> roomId

function generateRoomId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let id;
  do {
    id = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  } while (games.has(id));
  return id;
}

function broadcastState(roomId) {
  const game = games.get(roomId);
  if (!game) return;

  if (game.phase === PHASES.LOBBY) {
    io.to(roomId).emit('room_state', game.getLobbyState());
  } else {
    for (const [socketId] of game.players) {
      const socket = io.sockets.sockets.get(socketId);
      if (socket) socket.emit('game_state', game.getPlayerState(socketId));
    }
  }
}

io.on('connection', socket => {
  console.log('[+]', socket.id);

  socket.on('create_room', ({ name }) => {
    if (!name?.trim()) return socket.emit('error', 'Prénom requis');
    const roomId = generateRoomId();
    const game = new Game(roomId, socket.id);
    games.set(roomId, game);

    const r = game.addPlayer(socket.id, name.trim());
    if (r.error) return socket.emit('error', r.error);

    playerRooms.set(socket.id, roomId);
    socket.join(roomId);
    socket.emit('room_created', { roomId });
    broadcastState(roomId);
  });

  socket.on('join_room', ({ name, roomId }) => {
    const id = roomId?.toUpperCase().trim();
    if (!name?.trim() || !id) return socket.emit('error', 'Données invalides');
    const game = games.get(id);
    if (!game) return socket.emit('error', 'Salle introuvable');

    const r = game.addPlayer(socket.id, name.trim());
    if (r.error) return socket.emit('error', r.error);

    playerRooms.set(socket.id, id);
    socket.join(id);
    broadcastState(id);
  });

  socket.on('start_game', () => {
    const roomId = playerRooms.get(socket.id);
    const game = games.get(roomId);
    if (!game || game.hostId !== socket.id) return;
    const r = game.startGame();
    if (r.error) return socket.emit('error', r.error);
    broadcastState(roomId);
  });

  socket.on('werewolf_vote', ({ targetId }) => {
    const roomId = playerRooms.get(socket.id);
    const game = games.get(roomId);
    if (!game) return;
    game.werewolfVote(socket.id, targetId);
    broadcastState(roomId);
  });

  socket.on('seer_investigate', ({ targetId }) => {
    const roomId = playerRooms.get(socket.id);
    const game = games.get(roomId);
    if (!game) return;
    const result = game.seerInvestigate(socket.id, targetId);
    if (result) socket.emit('seer_result', result);
    broadcastState(roomId);
  });

  socket.on('witch_action', ({ heal, poison }) => {
    const roomId = playerRooms.get(socket.id);
    const game = games.get(roomId);
    if (!game) return;
    game.witchAction(socket.id, { heal: !!heal, poison: poison || null });
    broadcastState(roomId);
  });

  socket.on('start_day_vote', () => {
    const roomId = playerRooms.get(socket.id);
    const game = games.get(roomId);
    if (!game || game.hostId !== socket.id) return;
    game.startDayVote();
    broadcastState(roomId);
  });

  socket.on('day_vote', ({ targetId }) => {
    const roomId = playerRooms.get(socket.id);
    const game = games.get(roomId);
    if (!game) return;
    game.dayVote(socket.id, targetId);
    broadcastState(roomId);
  });

  socket.on('next_night', () => {
    const roomId = playerRooms.get(socket.id);
    const game = games.get(roomId);
    if (!game || game.hostId !== socket.id) return;
    game.nextNight();
    broadcastState(roomId);
  });

  socket.on('disconnect', () => {
    console.log('[-]', socket.id);
    const roomId = playerRooms.get(socket.id);
    if (!roomId) return;
    const game = games.get(roomId);
    if (game) {
      game.removePlayer(socket.id);
      if (game.players.size === 0) games.delete(roomId);
      else broadcastState(roomId);
    }
    playerRooms.delete(socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Serveur sur http://localhost:${PORT}`));
