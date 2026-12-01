export type Invocation = {
  arabe: string;
  francais: string;
  source: string;
};

// Invocations tirées du Coran (traductions à faire valider par SAKHO GROUP).
export const INVOCATIONS: Invocation[] = [
  {
    arabe: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    francais:
      'Seigneur, accorde-nous belle part ici-bas et belle part dans l’au-delà, et protège-nous du châtiment du Feu.',
    source: 'Al-Baqara, 2:201',
  },
  {
    arabe: 'رَبِّ زِدْنِي عِلْمًا',
    francais: 'Seigneur, accrois mes connaissances.',
    source: 'Ta-Ha, 20:114',
  },
  {
    arabe: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    francais: 'Allah nous suffit ; Il est notre meilleur garant.',
    source: 'Al-Imran, 3:173',
  },
];

/** La même invocation toute la journée (heure locale), une autre le lendemain. */
export function invocationDuJour(date = new Date()): Invocation {
  const jour = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
  return INVOCATIONS[jour % INVOCATIONS.length];
}
