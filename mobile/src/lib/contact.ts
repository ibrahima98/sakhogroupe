/**
 * Contact et pages publiques de SAKHO GROUP (exigences App Store 1.5 et 5.1.1, Google Play) :
 * les mêmes adresses figurent dans les fiches des stores.
 */
export const EMAIL_CONTACT = 'Sakhogroup123@gmail.com';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://sakhogroupe-j1a2.vercel.app';

/** Politique de confidentialité publiée sur le serveur (lien demandé par Apple et Google). */
export const URL_CONFIDENTIALITE = `${API_URL}/confidentialite`;
/** Page d'assistance (URL de support des fiches App Store et Google Play). */
export const URL_ASSISTANCE = `${API_URL}/assistance`;

/** Sources du Coran, citées dans « À propos » (règle 1.1.5 : textes religieux attribués). */
export const CREDITS_CORAN = [
  { role: 'Texte arabe', source: 'Mushaf ʿuthmānī (Tanzil), via api.alquran.cloud' },
  { role: 'Traduction française', source: 'Muhammad Hamidullah' },
  { role: 'Récitation', source: 'Mishary Rashid Alafasy, via quranicaudio.com' },
];
