export const ROLE_INFO = {
  villager: {
    icon: '🏘️',
    label: 'Villageois',
    desc: "Débattez et votez le jour pour éliminer les loups-garous avant qu'il ne soit trop tard.",
  },
  werewolf: {
    icon: '🐺',
    label: 'Loup-Garou',
    desc: 'Chaque nuit, choisissez une victime avec vos alliés. Le jour, cachez votre véritable nature.',
  },
  seer: {
    icon: '🔮',
    label: 'Voyante',
    desc: "Chaque nuit, percez le secret d'un joueur et découvrez s'il est loup-garou ou non.",
  },
  witch: {
    icon: '🧙',
    label: 'Sorcière',
    desc: "Vous disposez d'une potion de vie (sauver la victime) et d'une potion de mort, chacune utilisable une seule fois.",
  },
};

export const PHASE_LABELS = {
  night_werewolf: '🌙 Nuit — Loups-Garous',
  night_seer:     '🌙 Nuit — Voyante',
  night_witch:    '🌙 Nuit — Sorcière',
  day_reveal:     '☀️ Réveil du Village',
  day_vote:       '☀️ Vote du Village',
  day_result:     '☀️ Résultat du Vote',
  game_over:      '🏆 Fin de Partie',
};
