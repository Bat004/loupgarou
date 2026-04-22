import { gamePhasLabel, gameNightLabel, gamePlayers, actionContent, gameLog, esc } from './dom.js';
import { state } from '../state.js';
import { ROLE_INFO, PHASE_LABELS } from '../constants.js';
import {
  renderNightWerewolf,
  renderNightSeer,
  renderNightWitch,
  renderDayReveal,
  renderDayVote,
  renderDayResult,
  renderGameOver,
} from './phases.js';

const PHASE_RENDERERS = {
  night_werewolf: renderNightWerewolf,
  night_seer:     renderNightSeer,
  night_witch:    renderNightWitch,
  day_reveal:     renderDayReveal,
  day_vote:       renderDayVote,
  day_result:     renderDayResult,
  game_over:      renderGameOver,
};

export function renderGameState(gameState) {
  gamePhasLabel.textContent  = PHASE_LABELS[gameState.phase] || gameState.phase;
  gameNightLabel.textContent = gameState.night > 0 ? `Nuit ${gameState.night}` : '';

  // Réinitialise le résultat voyante au début de chaque nuit seer
  if (gameState.phase === 'night_seer') state.seerResult = null;

  renderPlayers(gameState);
  renderActionPanel(gameState);
  updateLog(gameState);
}

function renderPlayers(gameState) {
  gamePlayers.innerHTML = '';
  gameState.players.forEach(p => {
    const li = document.createElement('li');
    li.className = [
      'player-item',
      p.alive ? '' : 'dead',
      p.id === gameState.myId ? 'me' : '',
    ].join(' ');

    const showRole = !p.alive || gameState.phase === 'game_over';
    const roleTag = showRole && p.role
      ? `<span class="role-tag role-${p.role}">${ROLE_INFO[p.role]?.label || p.role}</span>`
      : '';

    li.innerHTML = `
      <span class="p-name">${esc(p.name)}${p.id === gameState.myId ? ' <em>(moi)</em>' : ''}</span>
      ${roleTag}
      ${!p.alive ? '<span class="dead-mark">✝</span>' : ''}
    `;
    gamePlayers.appendChild(li);
  });
}

function renderActionPanel(gameState) {
  actionContent.innerHTML = '';
  PHASE_RENDERERS[gameState.phase]?.(gameState);
}

function addLog(msg) {
  if (state.loggedMessages.has(msg)) return;
  state.loggedMessages.add(msg);
  const li = document.createElement('li');
  li.textContent = msg;
  gameLog.prepend(li);
}

function updateLog(gameState) {
  gameState.nightDeaths?.forEach(d => {
    const label = ROLE_INFO[d.role]?.label || d.role;
    addLog(`Nuit ${gameState.night} — ${d.name} (${label}) a été tué(e).`);
  });
  if (gameState.dayEliminated) {
    const label = ROLE_INFO[gameState.dayEliminated.role]?.label || gameState.dayEliminated.role;
    addLog(`Vote — ${gameState.dayEliminated.name} (${label}) a été éliminé(e).`);
  }
  if (gameState.dayNoElimination) {
    addLog("Vote — Aucun accord, personne n'a été éliminé(e).");
  }
}
