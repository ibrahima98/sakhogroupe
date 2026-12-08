/**
 * Chaînes YouTube de la communauté, lues dans l'application avec le lecteur officiel.
 * Aucune clé API ni stockage : chaque chaîne est jouée par sa playlist publique
 * « mises en ligne » (identifiant de chaîne UC… → playlist UU…), toujours à jour.
 */
export type Chaine = {
  id: string;
  nom: string;
  description: string;
  /** Adresse publique de la chaîne (ouverte dans YouTube). */
  url: string;
  /** Playlist des vidéos mises en ligne par la chaîne. */
  playlist: string;
};

export const CHAINES: Chaine[] = [
  {
    id: 'seneinfo',
    nom: 'Seneinfo International',
    description: 'L’actualité internationale de SAKHO GROUP, en français et en arabe.',
    url: 'https://www.youtube.com/@seneinfo',
    playlist: 'UU9ZqT3a8LesM1UEmhVoUoNA',
  },
  {
    id: 'tidjanitelevision',
    nom: 'Tidjani Television',
    description: 'Causeries, cérémonies et enseignements de la Tijâniyya.',
    url: 'https://www.youtube.com/@tidjanitelevision',
    playlist: 'UUYEwXSXVKBFrazxGMHUF0qw',
  },
];

/**
 * Origine déclarée au lecteur YouTube (en-tête Referer), comme l'exigent les règles des API
 * YouTube pour les applications : l'identifiant de l'app, en notation inversée.
 */
export const ORIGINE_APP = 'https://com.sakhogroup.app';

/** Taille minimale imposée par YouTube pour un lecteur intégré (200 × 200). */
export const TAILLE_MIN_LECTEUR = 200;
