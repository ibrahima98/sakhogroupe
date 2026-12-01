import type { ReactElement } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Colors } from '@/constants/theme';

// Icônes de l'application fournies avec la charte (09_Icones_application/SVG) :
// grille de 24 px, trait de 1,8 px, extrémités et angles arrondis, sans remplissage.
// Fichier généré à partir des SVG ; ne pas modifier les tracés à la main.

const TRACES = {
  accueil: (c) => (
    <>
      <Path d="M3 11l9-7.5L21 11" />
      <Path d="M5 9.5V20h5v-6h4v6h5V9.5" />
    </>
  ),
  actualiser: (c) => (
    <>
      <Path d="M20 11a8 8 0 10-2.3 6.3" />
      <Path d="M20 4v7h-7" />
    </>
  ),
  appeler: (c) => (
    <>
      <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z" />
    </>
  ),
  article: (c) => (
    <>
      <Rect x="4" y="4" width="16" height="16" rx="2" />
      <Path d="M8 9h8M8 13h8M8 17h5" />
    </>
  ),
  // Dessinée pour l'application (hors jeu de la charte) : le Coran ouvert sur son support en X (rahla).
  coran: (c) => (
    <>
      <Path d="M12 6.6C10 5 7 4.5 3.5 5v8.6c3.5-.5 6.5 0 8.5 1.6 2-1.6 5-2.1 8.5-1.6V5C17 4.5 14 5 12 6.6z" />
      <Path d="M12 6.6v8.6" />
      <Path d="M5.5 15.6L17.5 21M18.5 15.6L6.5 21" />
    </>
  ),
  document: (c) => (
    <>
      <Path d="M6 3h8l4 4v14H6z" />
      <Path d="M14 3v4h4M9 12h6M9 16h6" />
    </>
  ),
  email: (c) => (
    <>
      <Rect x="3" y="5" width="18" height="14" rx="2" />
      <Path d="M3 7l9 6 9-6" />
    </>
  ),
  favori: (c) => (
    <>
      <Path d="M6 3.5h12v17l-6-4.5-6 4.5z" />
    </>
  ),
  favori_coeur: (c) => (
    <>
      <Path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.5 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z" />
    </>
  ),
  heures_priere: (c) => (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7v5l3.5 2" />
    </>
  ),
  hotel: (c) => (
    <>
      <Path d="M3 20V6M3 14h18v6M21 14v-2a3 3 0 00-3-3h-7v5" />
      <Circle cx="7" cy="11" r="1.6" />
    </>
  ),
  lecture: (c) => (
    <>
      <Path d="M7 4.5v15l12-7.5z" fill={c} />
    </>
  ),
  livres: (c) => (
    <>
      <Path d="M5 4h4v16H5zM10 4h4v16h-4z" />
      <Path d="M15.5 6l3.6-.9 3 14.4-3.6.9z" />
    </>
  ),
  localisation: (c) => (
    <>
      <Path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" />
      <Circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  mode_nuit: (c) => (
    <>
      <Path d="M20 14.5A8 8 0 019.5 4a8.5 8.5 0 1010.5 10.5z" />
    </>
  ),
  notifications: (c) => (
    <>
      <Path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z" />
      <Path d="M10 21h4" />
    </>
  ),
  omra: (c) => (
    <>
      <Path d="M4 8l8-4 8 4v10l-8 3-8-3z" />
      <Path d="M4 8l8 3 8-3M12 11v10" />
    </>
  ),
  ouvrir_lien: (c) => (
    <>
      <Path d="M14 4h6v6M20 4l-9 9" />
      <Path d="M18 14v5H5V6h5" />
    </>
  ),
  partager: (c) => (
    <>
      <Path d="M12 15V3.5M7.5 8L12 3.5 16.5 8" />
      <Path d="M5 12v7.5h14V12" />
    </>
  ),
  pause: (c) => (
    <>
      <Path d="M8 5v14M16 5v14" strokeWidth={3} />
    </>
  ),
  plus: (c) => (
    <>
      <Circle cx="6" cy="12" r="1.5" fill={c} />
      <Circle cx="12" cy="12" r="1.5" fill={c} />
      <Circle cx="18" cy="12" r="1.5" fill={c} />
    </>
  ),
  precedent: (c) => (
    <>
      <Path d="M18 5v14l-9-7zM6 5v14" />
    </>
  ),
  priere_lune: (c) => (
    <>
      <Path d="M20 14.5A8 8 0 019.5 4a8.5 8.5 0 1010.5 10.5z" />
      <Path d="M17 4v3M15.5 5.5h3" />
    </>
  ),
  recherche: (c) => (
    <>
      <Circle cx="11" cy="11" r="6.5" />
      <Path d="M16 16l4.5 4.5" />
    </>
  ),
  reinitialiser: (c) => (
    <>
      <Path d="M4 12a8 8 0 112.3 5.7" />
      <Path d="M4 18v-6h6" />
    </>
  ),
  retour: (c) => (
    <>
      <Path d="M15 5l-7 7 7 7" />
    </>
  ),
  sites: (c) => (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  suivant: (c) => (
    <>
      <Path d="M6 5v14l9-7zM18 5v14" />
    </>
  ),
  tasbih: (c) => (
    <>
      <Circle cx="12" cy="5" r="1.8" />
      <Circle cx="18" cy="9" r="1.8" />
      <Circle cx="18" cy="16" r="1.8" />
      <Circle cx="12" cy="19.5" r="1.8" />
      <Circle cx="6" cy="16" r="1.8" />
      <Circle cx="6" cy="9" r="1.8" />
    </>
  ),
  telecharger: (c) => (
    <>
      <Path d="M12 4v11M7.5 11L12 15.5 16.5 11" />
      <Path d="M5 20h14" />
    </>
  ),
  video: (c) => (
    <>
      <Rect x="3" y="6" width="13" height="12" rx="2" />
      <Path d="M16 10.5l5-3v9l-5-3z" />
    </>
  ),
  visa: (c) => (
    <>
      <Rect x="5" y="3" width="14" height="18" rx="2" />
      <Circle cx="12" cy="10" r="3" />
      <Path d="M9 16h6" />
    </>
  ),
  voyage: (c) => (
    <>
      <Path d="M10.5 13.5L3 11l1.5-2 8 .8L17 5c1-1 2.6-1.2 3.3-.4.8.7.6 2.3-.4 3.3l-4.4 4.5.8 8-2 1.5-2.5-7.5L7.5 17.5 6.5 20l-1.5-1 .5-3" />
    </>
  ),
  whatsapp: (c) => (
    <>
      <Path d="M4 5h16v11H9l-5 4z" />
    </>
  ),
} satisfies Record<string, (couleur: string) => ReactElement>;

export type NomIcone = keyof typeof TRACES;

type Props = {
  nom: NomIcone;
  taille?: number;
  /** Vert foncé sur fond beige, jaune dans les pastilles vertes, vert foncé sur le jaune. */
  couleur?: string;
};

export function Icone({ nom, taille = 24, couleur = Colors.emerald }: Props) {
  return (
    <Svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke={couleur}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round">
      {TRACES[nom](couleur)}
    </Svg>
  );
}

/** true si l'icône existe dans le jeu de la charte (sinon on garde une icône générique). */
export function estNomIcone(nom: string): nom is NomIcone {
  return nom in TRACES;
}
