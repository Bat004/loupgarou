import { lobbyCode, lobbyPlayers, lobbyStatus, btnStart, esc } from './dom.js';
import { socket } from '../state.js';

export function renderLobby(state) {
  lobbyCode.textContent = state.roomId;
  lobbyPlayers.innerHTML = '';

  state.players.forEach(p => {
    const li = document.createElement('li');
    li.className = 'lobby-player';
    li.innerHTML = `
      <span class="player-name">${esc(p.name)}</span>
      ${p.isHost ? '<span class="crown" title="Hôte">♔</span>' : ''}
    `;
    lobbyPlayers.appendChild(li);
  });

  const isHost = state.hostId === socket.id;
  const count = state.players.length;

  if (isHost) {
    btnStart.classList.remove('hidden');
    lobbyStatus.textContent = count < 4
      ? `Il faut au moins 4 joueurs (${count}/4 connectés)`
      : `${count} joueur(s) prêts — vous pouvez démarrer !`;
  } else {
    btnStart.classList.add('hidden');
    lobbyStatus.textContent = `${count} joueur(s) connecté(s). En attente de l'hôte…`;
  }
}
