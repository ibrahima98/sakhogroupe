import { useWindowDimensions } from 'react-native';

import { Spacing } from '@/constants/theme';

/** Paliers de largeur (en points), à la manière des tailles « compact / regular » d'iOS. */
export const PALIERS = { moyen: 700, large: 1100 } as const;

/** Largeur de lecture confortable pour les pages de texte et de formulaires. */
export const LARGEUR_LECTURE = 720;

/**
 * Mise en page selon l'écran réel (téléphone ou tablette, portrait ou paysage) :
 * se recalcule à chaque rotation ou redimensionnement (iPad en Split View).
 */
export function useMiseEnPage() {
  const { width, height } = useWindowDimensions();
  const tablette = Math.min(width, height) >= 600;
  const colonnes = width >= PALIERS.large ? 3 : width >= PALIERS.moyen ? 2 : 1;
  return {
    largeur: width,
    hauteur: height,
    paysage: width > height,
    tablette,
    /** Colonnes pour les grilles de cartes (publications…). */
    colonnes,
    /** Marge latérale des pages. */
    marge: width >= PALIERS.moyen ? Spacing.five : Spacing.three + 6,
  };
}

/** Style des pages de texte et de formulaires : toute la largeur sur téléphone, centrée sur tablette. */
export const pageLecture = { width: '100%', maxWidth: LARGEUR_LECTURE, alignSelf: 'center' } as const;
