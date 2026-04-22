import { screens } from './dom.js';

export function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

export function activeScreen() {
  return Object.keys(screens).find(k => screens[k].classList.contains('active'));
}
