export type Hadith = {
  arabe: string;
  francais: string;
  source: string;
};

// Hadiths authentiques et très connus (traductions à faire valider par SAKHO GROUP).
export const HADITHS: Hadith[] = [
  {
    arabe: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ',
    francais: 'Les actes ne valent que par les intentions.',
    source: 'Al-Bukhari (1) et Muslim (1907)',
  },
  {
    arabe: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',
    francais: 'Aucun de vous n’est vraiment croyant tant qu’il n’aime pas pour son frère ce qu’il aime pour lui-même.',
    source: 'Al-Bukhari (13) et Muslim (45)',
  },
  {
    arabe: 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',
    francais: 'Que celui qui croit en Allah et au Jour dernier dise du bien ou se taise.',
    source: 'Al-Bukhari (6018) et Muslim (47)',
  },
  {
    arabe: 'لَا تَغْضَبْ',
    francais: 'Ne te mets pas en colère.',
    source: 'Al-Bukhari (6116)',
  },
  {
    arabe: 'الدِّينُ النَّصِيحَةُ',
    francais: 'La religion, c’est le bon conseil.',
    source: 'Muslim (55)',
  },
  {
    arabe: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ',
    francais: 'Fait partie de la perfection de l’islam d’une personne le fait de délaisser ce qui ne la concerne pas.',
    source: 'At-Tirmidhi (2317)',
  },
  {
    arabe: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    francais: 'Les actes les plus aimés d’Allah sont les plus réguliers, même s’ils sont peu nombreux.',
    source: 'Al-Bukhari (6464) et Muslim (783)',
  },
  {
    arabe: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    francais: 'Ton sourire à ton frère est pour toi une aumône.',
    source: 'At-Tirmidhi (1956)',
  },
];

/** Le même hadith toute la journée, un autre le lendemain. */
export function hadithDuJour(date = new Date()): Hadith {
  const jour = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
  return HADITHS[jour % HADITHS.length];
}
