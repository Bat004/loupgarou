import { $, actionContent, esc } from './dom.js';
import { socket, state } from '../state.js';
import { ROLE_INFO } from '../constants.js';

export function renderNightWerewolf(gameState) {
  const me = gameState.players.find(p => p.id === gameState.myId);
  if (gameState.myRole !== 'werewolf' || !me?.alive) {
    actionContent.innerHTML = '<p class="phase-msg sleep">🌙 Le village dort… Les loups-garous choisissent leur victime.</p>';
    return;
  }

  const alreadyVoted = gameState.werewolfVotes?.[gameState.myId];
  const targets = gameState.players.filter(
    p => p.alive && p.id !== gameState.myId && !gameState.werewolfIds.includes(p.id)
  );

  actionContent.innerHTML = `
    <p class="phase-msg">🐺 Choisissez votre victime :</p>
    <ul class="target-list" id="target-list"></ul>
    ${alreadyVoted ? '<p class="voted-msg">Vous avez voté. En attente des autres loups…</p>' : ''}
  `;

  const list = $('target-list');
  targets.forEach(p => {
    const isTargeted = gameState.werewolfVotes && Object.values(gameState.werewolfVotes).includes(p.id);
    const li = document.createElement('li');
    li.className = `target-item ${isTargeted ? 'targeted' : ''}`;
    li.innerHTML = `<button class="btn btn-target ${alreadyVoted ? 'disabled' : ''}" data-id="${p.id}">${esc(p.name)}${isTargeted ? ' 🎯' : ''}</button>`;
    list.appendChild(li);
  });

  if (!alreadyVoted) {
    list.addEventListener('click', e => {
      const btn = e.target.closest('[data-id]');
      if (btn) socket.emit('werewolf_vote', { targetId: btn.dataset.id });
    });
  }
}

export function renderNightSeer(gameState) {
  const me = gameState.players.find(p => p.id === gameState.myId);
  if (gameState.myRole !== 'seer' || !me?.alive) {
    actionContent.innerHTML = '<p class="phase-msg sleep">🌙 La voyante consulte les astres…</p>';
    return;
  }

  if (state.seerResult) {
    const cls = state.seerResult.isWerewolf ? 'wolf' : 'innocent';
    const msg = state.seerResult.isWerewolf
      ? `🐺 ${esc(state.seerResult.targetName)} est un Loup-Garou !`
      : `✅ ${esc(state.seerResult.targetName)} est innocent(e).`;
    actionContent.innerHTML = `
      <p class="phase-msg">Vous avez investigué.</p>
      <p class="seer-result ${cls}" id="seer-result-msg">${msg}</p>
    `;
    return;
  }

  const targets = gameState.players.filter(p => p.alive && p.id !== gameState.myId);
  actionContent.innerHTML = `
    <p class="phase-msg">🔮 Choisissez un joueur à investiguer :</p>
    <ul class="target-list" id="target-list"></ul>
  `;

  const list = $('target-list');
  targets.forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `<button class="btn btn-target" data-id="${p.id}">${esc(p.name)}</button>`;
    list.appendChild(li);
  });

  list.addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (btn) socket.emit('seer_investigate', { targetId: btn.dataset.id });
  });
}

export function renderNightWitch(gameState) {
  const me = gameState.players.find(p => p.id === gameState.myId);
  if (gameState.myRole !== 'witch' || !me?.alive) {
    actionContent.innerHTML = '<p class="phase-msg sleep">🌙 La sorcière prépare ses potions…</p>';
    return;
  }

  const victim = gameState.nightVictim
    ? gameState.players.find(p => p.id === gameState.nightVictim)
    : null;

  let html = '<div class="witch-panel">';

  if (victim && !gameState.witchHealUsed) {
    html += `
      <div class="witch-option">
        <p>🩸 Victime de cette nuit : <strong>${esc(victim.name)}</strong></p>
        <button class="btn btn-primary" id="btn-heal">💊 Utiliser la potion de vie</button>
      </div>
    `;
  } else if (gameState.witchHealUsed) {
    html += '<p class="used">Potion de vie déjà utilisée.</p>';
  } else {
    html += "<p class=\"used\">Personne n'a été désigné cette nuit.</p>";
  }

  if (!gameState.witchPoisonUsed) {
    const poisonTargets = gameState.players.filter(p => p.alive && p.id !== gameState.nightVictim);
    html += `
      <div class="witch-option">
        <p>☠️ Potion de mort — empoisonner :</p>
        <ul class="target-list" id="poison-list">
          ${poisonTargets.map(p =>
            `<li><button class="btn btn-target btn-poison" data-id="${p.id}">${esc(p.name)}</button></li>`
          ).join('')}
        </ul>
      </div>
    `;
  } else {
    html += '<p class="used">Potion de mort déjà utilisée.</p>';
  }

  html += '<button class="btn btn-secondary" id="btn-witch-pass">Ne rien faire</button></div>';
  actionContent.innerHTML = html;

  $('btn-heal')?.addEventListener('click', () => {
    socket.emit('witch_action', { heal: true, poison: null });
  });
  $('poison-list')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (btn) socket.emit('witch_action', { heal: false, poison: btn.dataset.id });
  });
  $('btn-witch-pass')?.addEventListener('click', () => {
    socket.emit('witch_action', { heal: false, poison: null });
  });
}

export function renderDayReveal(gameState) {
  let html = '';

  if (gameState.nightDeaths.length === 0) {
    html += "<p class=\"phase-msg\">🌅 Le village se réveille. Cette nuit, personne n'est mort.</p>";
  } else {
    html += '<p class="phase-msg">🌅 Le village se réveille. Des victimes ont été trouvées :</p>';
    html += '<ul class="death-list">';
    gameState.nightDeaths.forEach(d => {
      const label = ROLE_INFO[d.role]?.label || d.role;
      html += `<li class="death-item">💀 <strong>${esc(d.name)}</strong> — <span class="role-tag role-${d.role}">${label}</span></li>`;
    });
    html += '</ul>';
  }

  html += gameState.isHost
    ? '<button class="btn btn-primary" id="btn-start-vote">Commencer le vote</button>'
    : "<p class=\"waiting-msg\">En attente de l'hôte pour lancer le vote…</p>";

  actionContent.innerHTML = html;
  $('btn-start-vote')?.addEventListener('click', () => socket.emit('start_day_vote'));
}

export function renderDayVote(gameState) {
  const me = gameState.players.find(p => p.id === gameState.myId);
  const hasVoted = gameState.dayVoters.includes(gameState.myId);
  const alivePlayers = gameState.players.filter(p => p.alive);

  let html = `
    <p class="phase-msg">☀️ Qui est le loup ? Votez pour éliminer un suspect.</p>
    <p class="vote-count">${gameState.dayVoters.length} / ${alivePlayers.length} ont voté</p>
  `;

  if (!me?.alive) {
    html += '<p class="dead-msg">Vous êtes éliminé(e) et ne pouvez plus voter.</p>';
  } else if (hasVoted) {
    html += '<p class="voted-msg">Vous avez voté. En attente des autres joueurs…</p>';
  } else {
    const targets = alivePlayers.filter(p => p.id !== gameState.myId);
    html += `
      <ul class="target-list" id="vote-list">
        ${targets.map(p =>
          `<li><button class="btn btn-target" data-id="${p.id}">${esc(p.name)}</button></li>`
        ).join('')}
      </ul>
      <button class="btn btn-secondary" id="btn-abstain">S'abstenir</button>
    `;
  }

  actionContent.innerHTML = html;

  if (me?.alive && !hasVoted) {
    $('vote-list')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-id]');
      if (btn) socket.emit('day_vote', { targetId: btn.dataset.id });
    });
    $('btn-abstain')?.addEventListener('click', () => {
      socket.emit('day_vote', { targetId: 'abstain' });
    });
  }
}

export function renderDayResult(gameState) {
  let html = '';

  if (gameState.dayEliminated) {
    const label = ROLE_INFO[gameState.dayEliminated.role]?.label || gameState.dayEliminated.role;
    html += `
      <div class="result-card">
        <p class="result-msg">⚖️ Le village a voté !</p>
        <p class="eliminated"><strong>${esc(gameState.dayEliminated.name)}</strong> a été éliminé(e).</p>
        <p class="role-reveal">C'était un(e) <span class="role-tag role-${gameState.dayEliminated.role}">${label}</span></p>
      </div>
    `;
  } else {
    html += "<p class=\"result-msg\">⚖️ Aucun accord — personne n'a été éliminé(e) aujourd'hui.</p>";
  }

  html += gameState.isHost
    ? '<button class="btn btn-primary" id="btn-next-night">Passer à la nuit suivante</button>'
    : '<p class="waiting-msg">En attente de l\'hôte…</p>';

  actionContent.innerHTML = html;

  $('btn-next-night')?.addEventListener('click', () => {
    state.seerResult = null;
    state.loggedMessages.clear();
    socket.emit('next_night');
  });
}

export function renderGameOver(gameState) {
  const isVillageWin = gameState.winner === 'village';
  actionContent.innerHTML = `
    <div class="game-over-panel ${isVillageWin ? 'village-win' : 'wolf-win'}">
      <div class="winner-icon">${isVillageWin ? '🏘️' : '🐺'}</div>
      <h2 class="winner-title">${isVillageWin ? 'Le Village a gagné !' : 'Les Loups-Garous ont gagné !'}</h2>
      <p class="winner-sub">${isVillageWin ? 'Tous les loups-garous ont été éliminés.' : 'Les loups dominent le village.'}</p>
      <h3>Rôles révélés</h3>
      <ul class="roles-reveal">
        ${gameState.players.map(p => {
          const label = ROLE_INFO[p.role]?.label || p.role;
          return `
            <li class="${p.alive ? '' : 'dead'}">
              <span class="p-name">${esc(p.name)}</span>
              <span class="role-tag role-${p.role}">${label}</span>
              ${!p.alive ? '<span class="dead-mark">✝</span>' : ''}
            </li>`;
        }).join('')}
      </ul>
      <button class="btn btn-primary" onclick="location.reload()">Nouvelle partie</button>
    </div>
  `;
}
