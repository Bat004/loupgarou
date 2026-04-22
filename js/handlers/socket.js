import { socket, state } from '../state.js';
import { homeError, esc } from '../ui/dom.js';
import { showScreen, activeScreen } from '../ui/screens.js';
import { showError } from '../ui/toast.js';
import { renderLobby } from '../ui/lobby.js';
import { showRoleCard } from '../ui/roleCard.js';
import { renderGameState } from '../ui/game.js';

export function registerSocketHandlers() {
  socket.on('room_created', () => showScreen('lobby'));

  socket.on('room_state', gameState => {
    if (activeScreen() !== 'lobby') showScreen('lobby');
    renderLobby(gameState);
  });

  socket.on('game_state', gameState => {
    const screen = activeScreen();

    if (screen === 'lobby') {
      showRoleCard(gameState);
      state.pendingGameState = gameState;
      showScreen('role');
      return;
    }

    if (screen === 'role') {
      state.pendingGameState = gameState;
      return;
    }

    renderGameState(gameState);
  });

  socket.on('seer_result', result => {
    state.seerResult = result;
    const el = document.getElementById('seer-result-msg');
    if (el) {
      const msg = result.isWerewolf
        ? `🐺 ${esc(result.targetName)} est un Loup-Garou !`
        : `✅ ${esc(result.targetName)} est innocent(e).`;
      el.innerHTML = msg;
      el.className = `seer-result ${result.isWerewolf ? 'wolf' : 'innocent'}`;
    }
  });

  socket.on('error', msg => {
    homeError.textContent = msg;
    showError(msg);
  });
}
