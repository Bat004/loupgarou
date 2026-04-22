const ROLES = {
  VILLAGER: 'villager',
  WEREWOLF: 'werewolf',
  SEER: 'seer',
  WITCH: 'witch',
};

const PHASES = {
  LOBBY: 'lobby',
  NIGHT_WEREWOLF: 'night_werewolf',
  NIGHT_SEER: 'night_seer',
  NIGHT_WITCH: 'night_witch',
  DAY_REVEAL: 'day_reveal',
  DAY_VOTE: 'day_vote',
  DAY_RESULT: 'day_result',
  GAME_OVER: 'game_over',
};

const ROLE_LABELS = {
  villager: 'Villageois',
  werewolf: 'Loup-Garou',
  seer: 'Voyante',
  witch: 'Sorcière',
};

class Game {
  constructor(roomId, hostId) {
    this.roomId = roomId;
    this.hostId = hostId;
    this.phase = PHASES.LOBBY;
    this.players = new Map(); // socketId -> player

    this.night = 0;
    this.werewolfVotes = new Map(); // socketId -> targetId
    this.nightVictim = null;
    this.witchHealUsed = false;
    this.witchPoisonUsed = false;
    this.nightDeaths = [];

    this.dayVotes = new Map(); // socketId -> targetId
    this.dayEliminated = null; // { id, name, role } | null
    this.dayNoElimination = false;

    this.winner = null;
  }

  addPlayer(socketId, name) {
    if (this.phase !== PHASES.LOBBY) return { error: 'La partie a déjà commencé' };
    if (this.players.size >= 12) return { error: 'La salle est pleine' };
    if ([...this.players.values()].some(p => p.name === name))
      return { error: 'Ce prénom est déjà pris' };

    this.players.set(socketId, {
      id: socketId,
      name,
      role: null,
      alive: true,
      isHost: socketId === this.hostId,
    });
    return { success: true };
  }

  removePlayer(socketId) {
    this.players.delete(socketId);
    if (this.hostId === socketId) {
      const next = this.players.keys().next().value;
      if (next) {
        this.hostId = next;
        this.players.get(next).isHost = true;
      }
    }
  }

  getLobbyState() {
    return {
      roomId: this.roomId,
      phase: this.phase,
      hostId: this.hostId,
      players: [...this.players.values()].map(p => ({
        id: p.id,
        name: p.name,
        isHost: p.isHost,
      })),
    };
  }

  getPlayerState(socketId) {
    const player = this.players.get(socketId);
    const isGameOver = this.phase === PHASES.GAME_OVER;

    const players = [...this.players.values()].map(p => ({
      id: p.id,
      name: p.name,
      alive: p.alive,
      role: isGameOver ? p.role : undefined,
    }));

    const werewolfIds =
      player?.role === ROLES.WEREWOLF
        ? [...this.players.values()].filter(p => p.role === ROLES.WEREWOLF).map(p => p.id)
        : [];

    const werewolfVotes =
      player?.role === ROLES.WEREWOLF && this.phase === PHASES.NIGHT_WEREWOLF
        ? Object.fromEntries(this.werewolfVotes)
        : null;

    const dayVoters =
      this.phase === PHASES.DAY_VOTE ? [...this.dayVotes.keys()] : [];

    return {
      phase: this.phase,
      night: this.night,
      players,
      myId: socketId,
      myRole: player?.role,
      isHost: this.hostId === socketId,
      werewolfIds,
      werewolfVotes,
      nightVictim: player?.role === ROLES.WITCH ? this.nightVictim : null,
      witchHealUsed: this.witchHealUsed,
      witchPoisonUsed: this.witchPoisonUsed,
      nightDeaths: this.nightDeaths,
      dayEliminated: this.dayEliminated,
      dayNoElimination: this.dayNoElimination,
      dayVoters,
      winner: this.winner,
    };
  }

  startGame() {
    if (this.players.size < 4) return { error: 'Il faut au moins 4 joueurs' };
    this._assignRoles();
    this.night = 1;
    this.phase = PHASES.NIGHT_WEREWOLF;
    return { success: true };
  }

  _assignRoles() {
    const list = [...this.players.values()];
    const count = list.length;
    const wolfCount = count <= 6 ? 1 : count <= 9 ? 2 : 3;

    const roles = [ROLES.SEER, ROLES.WITCH];
    for (let i = 0; i < wolfCount; i++) roles.push(ROLES.WEREWOLF);
    while (roles.length < count) roles.push(ROLES.VILLAGER);

    for (let i = roles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [roles[i], roles[j]] = [roles[j], roles[i]];
    }

    list.forEach((p, i) => { p.role = roles[i]; });
  }

  werewolfVote(socketId, targetId) {
    const voter = this.players.get(socketId);
    if (!voter || voter.role !== ROLES.WEREWOLF || !voter.alive) return;
    if (this.phase !== PHASES.NIGHT_WEREWOLF) return;
    const target = this.players.get(targetId);
    if (!target || !target.alive) return;

    this.werewolfVotes.set(socketId, targetId);

    const aliveWolves = [...this.players.values()].filter(
      p => p.role === ROLES.WEREWOLF && p.alive
    );
    if (this.werewolfVotes.size >= aliveWolves.length) {
      this._resolveWerewolfVote();
    }
  }

  _resolveWerewolfVote() {
    const counts = {};
    for (const id of this.werewolfVotes.values()) {
      counts[id] = (counts[id] || 0) + 1;
    }
    const max = Math.max(...Object.values(counts));
    const candidates = Object.keys(counts).filter(id => counts[id] === max);
    this.nightVictim = candidates[Math.floor(Math.random() * candidates.length)];

    const aliveSeer = [...this.players.values()].find(
      p => p.role === ROLES.SEER && p.alive
    );
    const aliveWitch = [...this.players.values()].find(
      p => p.role === ROLES.WITCH && p.alive
    );

    if (aliveSeer) {
      this.phase = PHASES.NIGHT_SEER;
    } else if (aliveWitch) {
      this.phase = PHASES.NIGHT_WITCH;
    } else {
      this._resolveNight({ heal: false, poison: null });
    }
  }

  seerInvestigate(socketId, targetId) {
    const seer = this.players.get(socketId);
    if (!seer || seer.role !== ROLES.SEER || !seer.alive) return null;
    if (this.phase !== PHASES.NIGHT_SEER) return null;
    const target = this.players.get(targetId);
    if (!target || !target.alive) return null;

    const result = {
      targetId,
      targetName: target.name,
      isWerewolf: target.role === ROLES.WEREWOLF,
    };

    const aliveWitch = [...this.players.values()].find(
      p => p.role === ROLES.WITCH && p.alive
    );
    if (aliveWitch) {
      this.phase = PHASES.NIGHT_WITCH;
    } else {
      this._resolveNight({ heal: false, poison: null });
    }

    return result;
  }

  witchAction(socketId, { heal, poison }) {
    const witch = this.players.get(socketId);
    if (!witch || witch.role !== ROLES.WITCH || !witch.alive) return;
    if (this.phase !== PHASES.NIGHT_WITCH) return;

    const doHeal = heal && !this.witchHealUsed;
    const doPoison = poison && !this.witchPoisonUsed ? poison : null;

    if (doHeal) this.witchHealUsed = true;
    if (doPoison) this.witchPoisonUsed = true;

    this._resolveNight({ heal: doHeal, poison: doPoison });
  }

  _resolveNight({ heal, poison }) {
    this.nightDeaths = [];

    if (!heal && this.nightVictim) {
      const v = this.players.get(this.nightVictim);
      if (v && v.alive) {
        v.alive = false;
        this.nightDeaths.push({ id: v.id, name: v.name, role: v.role });
      }
    }

    if (poison) {
      const v = this.players.get(poison);
      if (v && v.alive) {
        v.alive = false;
        this.nightDeaths.push({ id: v.id, name: v.name, role: v.role });
      }
    }

    const winner = this._checkWin();
    if (winner) {
      this.winner = winner;
      this.phase = PHASES.GAME_OVER;
    } else {
      this.phase = PHASES.DAY_REVEAL;
    }
  }

  startDayVote() {
    if (this.phase !== PHASES.DAY_REVEAL) return false;
    this.phase = PHASES.DAY_VOTE;
    this.dayVotes.clear();
    this.dayEliminated = null;
    this.dayNoElimination = false;
    return true;
  }

  dayVote(socketId, targetId) {
    const voter = this.players.get(socketId);
    if (!voter || !voter.alive) return;
    if (this.phase !== PHASES.DAY_VOTE) return;
    if (this.dayVotes.has(socketId)) return;

    this.dayVotes.set(socketId, targetId);

    const alivePlayers = [...this.players.values()].filter(p => p.alive);
    if (this.dayVotes.size >= alivePlayers.length) {
      this._resolveDayVote();
    }
  }

  _resolveDayVote() {
    const counts = {};
    for (const id of this.dayVotes.values()) {
      if (id === 'abstain') continue;
      counts[id] = (counts[id] || 0) + 1;
    }

    if (Object.keys(counts).length === 0) {
      this.dayNoElimination = true;
    } else {
      const max = Math.max(...Object.values(counts));
      const candidates = Object.keys(counts).filter(id => counts[id] === max);
      if (candidates.length > 1) {
        this.dayNoElimination = true;
      } else {
        const p = this.players.get(candidates[0]);
        if (p) {
          p.alive = false;
          this.dayEliminated = { id: p.id, name: p.name, role: p.role };
        }
      }
    }

    const winner = this._checkWin();
    if (winner) {
      this.winner = winner;
      this.phase = PHASES.GAME_OVER;
    } else {
      this.phase = PHASES.DAY_RESULT;
    }
  }

  nextNight() {
    if (this.phase !== PHASES.DAY_RESULT) return false;
    this.night++;
    this.phase = PHASES.NIGHT_WEREWOLF;
    this.werewolfVotes.clear();
    this.nightVictim = null;
    this.nightDeaths = [];
    return true;
  }

  _checkWin() {
    const alive = [...this.players.values()].filter(p => p.alive);
    const wolves = alive.filter(p => p.role === ROLES.WEREWOLF);
    const others = alive.filter(p => p.role !== ROLES.WEREWOLF);
    if (wolves.length === 0) return 'village';
    if (wolves.length >= others.length) return 'werewolves';
    return null;
  }
}

module.exports = { Game, PHASES, ROLES, ROLE_LABELS };
