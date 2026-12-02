import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { contenuSourate } from '@/lib/coran';

/**
 * Audio des sourates téléchargé pour l'écoute hors ligne, dans le dossier privé de
 * l'application (non sauvegardé ailleurs, supprimé avec l'application).
 */
export const horsLigneDisponible = Platform.OS !== 'web';

// En dessous, le fichier est tronqué ou n'est pas un MP3 (page d'erreur…).
const TAILLE_MIN = 20_000;

const dossier = () => new Directory(Paths.document, 'coran-audio');
const nomFichier = (numero: number) => `${String(numero).padStart(3, '0')}.mp3`;
const fichier = (numero: number) => new File(dossier(), nomFichier(numero));

/** Progression (0 à 1) des téléchargements en cours. */
let enCours: Record<number, number> = {};
let version = 0;
const abonnes = new Set<() => void>();
const notifier = () => {
  version++;
  abonnes.forEach((f) => f());
};

export function useHorsLigne() {
  useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => version,
  );
  return { enCours, estTelecharge };
}

export function estTelecharge(numero: number) {
  if (!horsLigneDisponible) return false;
  try {
    const f = fichier(numero);
    return f.exists && f.size >= TAILLE_MIN;
  } catch {
    return false;
  }
}

/** Adresse à lire : le fichier téléchargé s'il existe, sinon le flux en ligne. */
export function sourceAudio(numero: number) {
  return estTelecharge(numero) ? fichier(numero).uri : contenuSourate(numero).audio;
}

export async function telecharger(numero: number) {
  if (!horsLigneDisponible || numero in enCours || estTelecharge(numero)) return;
  const url = contenuSourate(numero).audio;
  // Adresse fixe des données embarquées ; on refuse tout ce qui n'est pas https.
  if (!url.startsWith('https://')) throw new Error('Adresse audio non sécurisée');

  const dir = dossier();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  // Fichier partiel à part : une coupure ne laisse jamais un MP3 incomplet passer pour téléchargé.
  const partiel = new File(dir, `${nomFichier(numero)}.part`);
  if (partiel.exists) partiel.delete();

  enCours = { ...enCours, [numero]: 0 };
  notifier();
  try {
    const tache = File.createDownloadTask(url, partiel, {
      // iOS transmet ces tailles en BigInt (entiers 64 bits) : converties avant tout calcul.
      onProgress: ({ bytesWritten, totalBytes }) => {
        const total = Number(totalBytes);
        if (total > 0) {
          enCours = { ...enCours, [numero]: Math.min(1, Number(bytesWritten) / total) };
          notifier();
        }
      },
    });
    const telecharge = await tache.downloadAsync();
    if (!telecharge || telecharge.size < TAILLE_MIN) throw new Error('Fichier audio invalide');
    const final = fichier(numero);
    if (final.exists) final.delete();
    telecharge.move(final);
  } catch (erreur) {
    if (partiel.exists) partiel.delete();
    throw erreur;
  } finally {
    const { [numero]: _, ...reste } = enCours;
    enCours = reste;
    notifier();
  }
}

export function supprimerTelechargement(numero: number) {
  const f = fichier(numero);
  if (f.exists) f.delete();
  notifier();
}
