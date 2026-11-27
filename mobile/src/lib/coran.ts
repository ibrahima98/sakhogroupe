import index from '@/data/coran.json';
import { CHARGEURS } from '@/data/sourates';
import { creerStore } from '@/lib/store';

export type Sourate = {
  numero: number;
  nom: string;
  arabe: string;
  versets: number;
  revelation: 'mecquoise' | 'médinoise';
};

export type Verset = {
  numero: number;
  arabe: string;
  francais: string;
  /** Début du verset dans l'audio de la sourate, en ms. */
  debut: number;
};

export type ContenuSourate = {
  numero: number;
  /** Récitation complète de la sourate (Mishary Rashid Alafasy), en https. */
  audio: string;
  /** Durée de l'audio, en ms. */
  duree: number;
  versets: Verset[];
};

export type Position = { sourate: number; verset: number };

export const SOURATES = index.sourates as Sourate[];
export const JUZ = index.juz as (Position & { juz: number })[];
export const PAGES = index.pages as (Position & { page: number })[];
export const NB_SOURATES = SOURATES.length;
export const RECITATEUR = 'Mishary Rashid Alafasy';
export const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

/** Numéro de sourate valide (1 à 114) lu dans un paramètre de route, sinon null. */
export function numeroSourate(valeur: unknown): number | null {
  const n = Number(Array.isArray(valeur) ? valeur[0] : valeur);
  return Number.isInteger(n) && n >= 1 && n <= NB_SOURATES ? n : null;
}

export function sourate(numero: number): Sourate {
  return SOURATES[numero - 1];
}

/** La basmala précède chaque sourate, sauf Al-Fatiha (où elle est le verset 1) et At-Tawba. */
export function aBasmala(numero: number) {
  return numero !== 1 && numero !== 9;
}

type Brut = { numero: number; audio: string; duree: number; versets: [string, string, number][] };
const cache = new Map<number, ContenuSourate>();

/** Texte complet d'une sourate, embarqué dans l'application et chargé à la demande. */
export function contenuSourate(numero: number): ContenuSourate {
  const enCache = cache.get(numero);
  if (enCache) return enCache;
  const brut = CHARGEURS[numero]() as Brut;
  const contenu: ContenuSourate = {
    numero,
    audio: brut.audio,
    duree: brut.duree,
    versets: brut.versets.map(([arabe, francais, debut], i) => ({ numero: i + 1, arabe, francais, debut })),
  };
  cache.set(numero, contenu);
  return contenu;
}

/** Verset en cours à la position audio donnée (ms), par recherche dichotomique. */
export function versetA(contenu: ContenuSourate, positionMs: number): number {
  const { versets } = contenu;
  let bas = 0;
  let haut = versets.length - 1;
  while (bas < haut) {
    const milieu = Math.ceil((bas + haut) / 2);
    if (versets[milieu].debut <= positionMs) bas = milieu;
    else haut = milieu - 1;
  }
  return bas + 1;
}

const CHIFFRES_ARABES = '٠١٢٣٤٥٦٧٨٩';
export function chiffresArabes(n: number) {
  return String(n).replace(/\d/g, (c) => CHIFFRES_ARABES[Number(c)]);
}

/** Minuscules, sans accents, tirets ni apostrophes : « Al-Ma'ida » → « almaida ». */
function normaliser(texte: string) {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ]/g, '');
}

// Noms arabes sans signes diacritiques, pour chercher « الفاتحة » comme « ٱلْفَاتِحَةِ ».
const sansHarakat = (texte: string) => texte.replace(/[ً-ٰٟۖ-ۭ]/g, '').replace(/ٱ/g, 'ا');

export function rechercherSourates(recherche: string): Sourate[] {
  const brut = recherche.trim();
  if (!brut) return SOURATES;
  const q = normaliser(brut);
  const qArabe = sansHarakat(brut);
  return SOURATES.filter(
    (s) =>
      String(s.numero) === q ||
      normaliser(s.nom).includes(q) ||
      // « Baqara » trouve aussi « Al-Baqara » sans l'article.
      normaliser(s.nom.replace(/^(al|an|ar|as|at|ad|adh|az|ash)-/i, '')).startsWith(q) ||
      sansHarakat(s.arabe).includes(qArabe),
  );
}

export function formatTemps(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${String(m).padStart(2, '0')}:${s}`;
}

// --- Préférences de lecture, gardées sur le téléphone ---

export type MarquePage = Position & { date: string };

type EtatLecture = {
  favoris: number[];
  marquePages: MarquePage[];
  /** Dernier verset lu, pour « Reprendre la lecture ». */
  derniere: Position | null;
  nuit: boolean;
  /** Répéter la sourate en boucle. */
  repeter: boolean;
};

const lecture = creerStore<EtatLecture>(
  'coran',
  { favoris: [], marquePages: [], derniere: null, nuit: false, repeter: false },
  (defaut, lu) => ({ ...defaut, ...lu }),
);

export const useLectureCoran = lecture.useValeur;
export const lectureCoran = lecture.get;

export function basculerFavori(numero: number) {
  lecture.set((e) => ({
    ...e,
    favoris: e.favoris.includes(numero)
      ? e.favoris.filter((n) => n !== numero)
      : [...e.favoris, numero].sort((a, b) => a - b),
  }));
}

export function estMarquePage(e: EtatLecture, { sourate: s, verset: v }: Position) {
  return e.marquePages.some((m) => m.sourate === s && m.verset === v);
}

export function basculerMarquePage(position: Position) {
  lecture.set((e) =>
    estMarquePage(e, position)
      ? {
          ...e,
          marquePages: e.marquePages.filter((m) => m.sourate !== position.sourate || m.verset !== position.verset),
        }
      : { ...e, marquePages: [{ ...position, date: new Date().toISOString() }, ...e.marquePages] },
  );
}

export function memoriserLecture(position: Position) {
  const avant = lecture.get().derniere;
  if (avant?.sourate === position.sourate && avant.verset === position.verset) return;
  lecture.set((e) => ({ ...e, derniere: position }));
}

export function basculerNuitCoran() {
  lecture.set((e) => ({ ...e, nuit: !e.nuit }));
}

export function basculerRepeter() {
  lecture.set((e) => ({ ...e, repeter: !e.repeter }));
}
