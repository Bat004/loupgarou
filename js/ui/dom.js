export const $ = id => document.getElementById(id);

export const screens = ['home', 'lobby', 'role', 'game'].reduce((acc, k) => {
  acc[k] = $(`screen-${k}`);
  return acc;
}, {});

// home
export const playerNameInput = $('player-name');
export const roomCodeInput    = $('room-code');
export const btnCreate        = $('btn-create');
export const btnJoin          = $('btn-join');
export const homeError        = $('home-error');

// lobby
export const lobbyCode    = $('lobby-code');
export const lobbyPlayers = $('lobby-players');
export const lobbyStatus  = $('lobby-status');
export const btnStart     = $('btn-start');

// role
export const roleCard   = $('role-card');
export const roleIcon   = $('role-icon');
export const roleName   = $('role-name');
export const roleDesc   = $('role-desc');
export const roleAllies = $('role-allies');
export const btnReady   = $('btn-ready');

// game
export const gamePhasLabel  = $('game-phase-label');
export const gameNightLabel = $('game-night-label');
export const gamePlayers    = $('game-players');
export const actionContent  = $('action-content');
export const gameLog        = $('game-log');
export const errorToast     = $('error-toast');

export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
