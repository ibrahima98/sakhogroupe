import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { type Paginee, useApi } from '@/lib/api';
import { creerStore } from '@/lib/store';

/** Livre PDF publié par l'administrateur (route /api/livres). */
export type Livre = {
  id: string;
  titre: string;
  titre_arabe: string | null;
  auteur: string | null;
  description: string | null;
  langues: string[];
  rubrique: string | null;
  pdf: string;
  /** 1re page du PDF ; sinon l'app dessine une couverture aux couleurs de la charte. */
  couverture: string | null;
  pages: number | null;
  taille: number | null;
  /** Change quand le PDF est remplacé : le livre téléchargé est alors périmé. */
  version: string;
};

/** Une page du catalogue (recherche faite par le serveur), gardée sur le téléphone pour le hors ligne. */
export function useLivres({ page, parPage, q }: { page: number; parPage: number; q: string }) {
  const etat = useApi<Paginee<Livre>>('/api/livres', { page, par_page: parPage, q: q || undefined });
  return {
    ...etat,
    livres: etat.donnees?.elements ?? [],
    total: etat.donnees?.total ?? 0,
    pages: etat.donnees?.pages ?? 1,
  };
}

/**
 * Un livre par son identifiant : la fiche gardée sur le téléphone s'affiche tout de suite (et sans
 * connexion), puis celle du serveur la remplace (nouvelle version du PDF, livre retiré…).
 */
export function useLivre(id: string) {
  const etat = useApi<Paginee<Livre>>('/api/livres', { id });
  const { fiches } = useLectureLivres();
  const enLigne = etat.donnees?.elements[0];
  const retire = !!etat.donnees && !etat.depuisCache && !etat.perimees && !enLigne;
  return { livre: retire ? undefined : (enLigne ?? fiches[id]), chargement: etat.chargement, erreur: etat.erreur };
}

const NOMS_LANGUES: Record<string, string> = { ar: 'Arabe', fr: 'Français', en: 'Anglais' };
export const nomsLangues = (langues: string[]) => langues.map((l) => NOMS_LANGUES[l] ?? l).join(' · ');

export function tailleLisible(octets: number | null) {
  if (!octets) return '';
  return octets < 1_000_000
    ? `${Math.max(1, Math.round(octets / 1000))} Ko`
    : `${(octets / 1_000_000).toFixed(1).replace('.', ',')} Mo`;
}

/** Minuscules, sans accents ni signes : « Ḥasbunā » → « hasbuna ». */
const normaliser = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[̀-ͯʾʿ’']/g, '')
    .toLowerCase();

export function rechercherLivres(livres: Livre[], recherche: string) {
  const q = normaliser(recherche.trim());
  if (!q) return livres;
  return livres.filter((l) =>
    [l.titre, l.titre_arabe, l.auteur, l.rubrique, l.description].some(
      (champ) => champ && normaliser(champ).includes(q),
    ),
  );
}

// --- Progression de lecture, gardée sur le téléphone ---

type Progression = { page: number; pages: number; date: string };

type EtatLecture = {
  /** Fiche des livres ouverts : « En cours » et « Téléchargés » s'affichent sans connexion. */
  fiches: Record<string, Livre>;
  progression: Record<string, Progression>;
  marquePages: Record<string, number[]>;
  /** Version de chaque livre téléchargé (téléphone uniquement). */
  telecharges: Record<string, string>;
  nuit: boolean;
};

const lecture = creerStore<EtatLecture>(
  'livres',
  { fiches: {}, progression: {}, marquePages: {}, telecharges: {}, nuit: false },
  (defaut, lu) => ({ ...defaut, ...lu }),
);

export const useLectureLivres = lecture.useValeur;
export const lectureLivres = lecture.get;
export const lectureLivresChargee = lecture.charge;

/** Part lue (0 à 1) : la dernière page ouverte compte comme lue. */
export function partLue(p: Progression | undefined) {
  return p && p.pages > 0 ? Math.min(1, p.page / p.pages) : 0;
}

export function memoriserFiche(livre: Livre) {
  const avant = lecture.get().fiches[livre.id];
  if (avant && JSON.stringify(avant) === JSON.stringify(livre)) return;
  lecture.set((e) => ({ ...e, fiches: { ...e.fiches, [livre.id]: livre } }));
}

export function memoriserPage(id: string, page: number, pages: number) {
  const avant = lecture.get().progression[id];
  if (avant?.page === page && avant.pages === pages) return;
  lecture.set((e) => ({
    ...e,
    progression: { ...e.progression, [id]: { page, pages, date: new Date().toISOString() } },
  }));
}

export function basculerMarquePage(id: string, page: number) {
  lecture.set((e) => {
    const pages = e.marquePages[id] ?? [];
    const suivantes = pages.includes(page) ? pages.filter((p) => p !== page) : [...pages, page].sort((a, b) => a - b);
    return { ...e, marquePages: { ...e.marquePages, [id]: suivantes } };
  });
}

export function basculerNuitLivres() {
  lecture.set((e) => ({ ...e, nuit: !e.nuit }));
}

// --- Téléchargement pour la lecture hors ligne ---

/** Le web lit le PDF en ligne ; le téléphone le garde dans le dossier privé de l'application. */
export const horsLigneDisponible = Platform.OS !== 'web';

// En dessous, ce n'est pas un PDF complet (page d'erreur, coupure…).
const TAILLE_MIN = 1_000;
const dossier = () => new Directory(Paths.document, 'livres');
// L'identifiant vient de l'API : seuls lettres, chiffres et tirets entrent dans le nom du fichier.
const fichier = (id: string) => new File(dossier(), `${id.replace(/[^\w-]/g, '')}.pdf`);

let enCours: Record<string, number> = {};
let version = 0;
const abonnes = new Set<() => void>();
const notifier = () => {
  version++;
  abonnes.forEach((f) => f());
};

/** Progression (0 à 1) des téléchargements en cours. */
export function useTelechargementsLivres() {
  useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => version,
  );
  return enCours;
}

/** true si le livre est sur le téléphone, dans sa dernière version. */
export function estTelecharge(livre: Livre, etat = lecture.get()) {
  if (!horsLigneDisponible || etat.telecharges[livre.id] !== livre.version) return false;
  try {
    const f = fichier(livre.id);
    return f.exists && f.size >= TAILLE_MIN;
  } catch {
    return false;
  }
}

/** Télécharge le PDF (si besoin) et renvoie le fichier local. */
export async function telechargerLivre(livre: Livre): Promise<File> {
  if (estTelecharge(livre)) return fichier(livre.id);
  // MASVS-NETWORK : en production, les livres ne viennent que d'adresses https.
  if (!__DEV__ && !livre.pdf.startsWith('https://')) throw new Error('Adresse du livre non sécurisée.');

  const dir = dossier();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const final = fichier(livre.id);
  // Fichier partiel à part : une coupure ne laisse jamais un PDF incomplet passer pour téléchargé.
  const partiel = new File(dir, `${final.name}.part`);
  if (partiel.exists) partiel.delete();

  enCours = { ...enCours, [livre.id]: 0 };
  notifier();
  try {
    const tache = File.createDownloadTask(livre.pdf, partiel, {
      // iOS transmet ces tailles en BigInt (entiers 64 bits) : converties avant tout calcul.
      onProgress: ({ bytesWritten, totalBytes }) => {
        const total = Number(totalBytes);
        if (total > 0) {
          enCours = { ...enCours, [livre.id]: Math.min(1, Number(bytesWritten) / total) };
          notifier();
        }
      },
    });
    const telecharge = await tache.downloadAsync();
    // Un PDF commence toujours par « %PDF » : on écarte une page d'erreur servie à la place.
    if (!telecharge || telecharge.size < TAILLE_MIN || !(await debutPdf(telecharge))) {
      throw new Error('Le fichier reçu n’est pas un PDF valide.');
    }
    if (final.exists) final.delete();
    telecharge.move(final);
    lecture.set((e) => ({ ...e, telecharges: { ...e.telecharges, [livre.id]: livre.version } }));
    return final;
  } catch (erreur) {
    if (partiel.exists) partiel.delete();
    throw erreur;
  } finally {
    const { [livre.id]: _, ...reste } = enCours;
    enCours = reste;
    notifier();
  }
}

async function debutPdf(f: File) {
  const poignee = f.open();
  try {
    const octets = await poignee.readBytes(4);
    return String.fromCharCode(...octets) === '%PDF';
  } finally {
    poignee.close();
  }
}

export function supprimerLivre(id: string) {
  const f = fichier(id);
  if (f.exists) f.delete();
  lecture.set((e) => {
    const { [id]: _, ...telecharges } = e.telecharges;
    return { ...e, telecharges };
  });
}
