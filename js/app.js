import { socket, state } from './state.js';
import { playerNameInput, roomCodeInput, btnCreate, btnJoin, homeError, btnStart, btnReady } from './ui/dom.js';
import { showScreen } from './ui/screens.js';
import { renderGameState } from './ui/game.js';
import { registerSocketHandlers } from './handlers/socket.js';

registerSocketHandlers();

// ── Accueil ───────────────────────────────────────────────────
btnCreate.addEventListener('click', () => {
  const name = playerNameInput.value.trim();
  if (!name) { homeError.textContent = 'Entrez votre prénom'; return; }
  homeError.textContent = '';
  socket.emit('create_room', { name });
});

btnJoin.addEventListener('click', () => {
  const name = playerNameInput.value.trim();
  const code = roomCodeInput.value.trim().toUpperCase();
  if (!name) { homeError.textContent = 'Entrez votre prénom'; return; }
  if (code.length !== 4) { homeError.textContent = 'Code à 4 lettres requis'; return; }
  homeError.textContent = '';
  socket.emit('join_room', { name, roomId: code });
});

[playerNameInput, roomCodeInput].forEach(input => {
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') (input === roomCodeInput ? btnJoin : btnCreate).click();
  });
});

// ── Salon d'attente ───────────────────────────────────────────
btnStart.addEventListener('click', () => socket.emit('start_game'));

// ── Révélation du rôle ────────────────────────────────────────
btnReady.addEventListener('click', () => {
  showScreen('game');
  if (state.pendingGameState) {
    renderGameState(state.pendingGameState);
    state.pendingGameState = null;
  }
});
