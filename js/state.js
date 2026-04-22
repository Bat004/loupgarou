import { io } from 'socket.io-client';

export const socket = io(__SERVER_URL__);

// Shared mutable state — mutate properties directly, never reassign the object
export const state = {
  pendingGameState: null,
  seerResult: null,
  loggedMessages: new Set(),
};
