import { roleCard, roleIcon, roleName, roleDesc, roleAllies } from './dom.js';
import { ROLE_INFO } from '../constants.js';

export function showRoleCard(state) {
  const info = ROLE_INFO[state.myRole] || { icon: '❓', label: state.myRole, desc: '' };
  roleIcon.textContent = info.icon;
  roleName.textContent = info.label;
  roleDesc.textContent = info.desc;
  roleCard.dataset.role = state.myRole;

  if (state.myRole === 'werewolf' && state.werewolfIds.length > 1) {
    const allies = state.werewolfIds
      .filter(id => id !== state.myId)
      .map(id => state.players.find(p => p.id === id)?.name)
      .filter(Boolean);
    if (allies.length) {
      roleAllies.textContent = `Vos alliés loups : ${allies.join(', ')}`;
      roleAllies.classList.remove('hidden');
      return;
    }
  }
  roleAllies.classList.add('hidden');
}
