/**
 * Charte SAKHO GROUP SARL : palette de la diapo « Palette et principes », complétée
 * par les teintes relevées dans les écrans des maquettes (SAKHO_tous_les_ecrans.svg).
 */

export const Colors = {
  // Palette officielle
  background: '#F7F3E9', // fond de l'application
  sand: '#E9DEC3', // panneau sable
  emerald: '#0D3A2D', // vert émeraude
  yellow: '#FFB804', // actions
  orange: '#C46F18', // mosquée (illustration uniquement)
  card: '#FFFFFF', // cartes et tuiles

  // Teintes des maquettes
  text: '#1D2A26', // encre (texte), charte p. 08
  textSecondary: '#6E7B75', // texte secondaire, icônes inactives
  gold: '#B7791F', // petits titres et accents (« Site sélectionné », sources…)
  goldCounter: '#C98A00', // grand compteur du tasbih
  onYellow: '#3A2A00', // texte sur bouton jaune
  emeraldDeep: '#12302A', // vert plus sombre (mode nuit, bordures sur vert)
  border: '#E0D5B8', // contours des cartes et pastilles
  ornament: '#D6B56D', // rosace dorée en fond d'écran

  // Interface
  skeleton: '#E6DDC8',
  danger: '#B3261E',
} as const;

export const Fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  extrabold: 'Poppins_800ExtraBold',
  arabic: 'Amiri_400Regular',
  arabicBold: 'Amiri_700Bold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

// Tablettes : l'interface reste dans une colonne centrée, le fond beige occupe les côtés.
export const LargeurMax = 640;

// Arrondis des maquettes : 15 (cartes), 18 (panneaux), 20 (pilules et grands blocs).
export const Radius = {
  sm: 10,
  md: 15,
  panel: 18,
  lg: 20,
  pill: 999,
} as const;
