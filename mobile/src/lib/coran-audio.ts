import { type AudioPlayer, type AudioStatus, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useSyncExternalStore } from 'react';

import { contenuSourate, lectureCoran, NB_SOURATES, RECITATEUR, sourate as infoSourate, versetA } from '@/lib/coran';
import { sourceAudio } from '@/lib/coran-hors-ligne';

/**
 * Lecteur audio du Coran, unique pour toute l'application : il continue quand on change
 * de page, écran verrouillé et en arrière-plan, et enchaîne les sourates.
 */

export type EtatAudio = {
  /** Sourate chargée, null si aucun audio. */
  sourate: number | null;
  verset: number;
  enLecture: boolean;
  chargement: boolean;
  position: number;
  duree: number;
  erreur: string | null;
};

const ARRET: EtatAudio = {
  sourate: null,
  verset: 1,
  enLecture: false,
  chargement: false,
  position: 0,
  duree: 0,
  erreur: null,
};

let etat = ARRET;
const abonnes = new Set<() => void>();
function changer(modif: Partial<EtatAudio>) {
  etat = { ...etat, ...modif };
  abonnes.forEach((f) => f());
}

export function useAudioCoran() {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => etat,
    () => etat,
  );
}

let lecteur: AudioPlayer | null = null;
let delaiErreur: ReturnType<typeof setTimeout> | undefined;
// Position demandée avant que l'audio soit prêt (reprise à un verset précis).
let positionEnAttente: number | null = null;

function surStatut(statut: AudioStatus) {
  const numero = etat.sourate;
  if (!numero) return;
  const contenu = contenuSourate(numero);
  let position = statut.currentTime * 1000;

  if (positionEnAttente !== null) {
    position = positionEnAttente;
    if (statut.isLoaded) {
      positionEnAttente = null;
      lecteur?.seekTo(position / 1000);
    }
  }
  if (statut.isLoaded) clearTimeout(delaiErreur);

  if (statut.didJustFinish && !statut.loop) {
    // Fin de la sourate : on enchaîne avec la suivante, comme une récitation continue.
    if (numero < NB_SOURATES) ecouter(numero + 1);
    else changer({ enLecture: false, position: 0, verset: 1 });
    return;
  }

  changer({
    enLecture: statut.playing,
    chargement: !statut.isLoaded || statut.isBuffering,
    position,
    duree: statut.duration > 0 ? statut.duration * 1000 : contenu.duree,
    verset: versetA(contenu, position),
    erreur: statut.isLoaded ? null : etat.erreur,
  });
}

function obtenirLecteur() {
  if (lecteur) return lecteur;
  // Lecture même en mode silencieux, en arrière-plan ; « doNotMix » donne les commandes de l'écran verrouillé.
  setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
  }).catch(() => {});
  lecteur = createAudioPlayer(null, { updateInterval: 250 });
  lecteur.addListener('playbackStatusUpdate', surStatut);
  return lecteur;
}

/** Écoute une sourate, à partir du verset donné. */
export function ecouter(numero: number, verset = 1) {
  const p = obtenirLecteur();
  const contenu = contenuSourate(numero);
  const debut = contenu.versets[Math.min(Math.max(verset, 1), contenu.versets.length) - 1].debut;

  if (etat.sourate !== numero) {
    positionEnAttente = debut > 0 ? debut : null;
    p.replace({ uri: sourceAudio(numero) });
    changer({
      sourate: numero,
      verset,
      position: debut,
      duree: contenu.duree,
      chargement: true,
      erreur: null,
    });
    const { nom } = infoSourate(numero);
    p.setActiveForLockScreen(true, { title: nom, artist: RECITATEUR, albumTitle: 'Le Saint Coran' });
    clearTimeout(delaiErreur);
    delaiErreur = setTimeout(() => {
      if (!p.isLoaded) {
        changer({ erreur: 'Audio indisponible. Vérifiez la connexion ou téléchargez la sourate.', chargement: false });
      }
    }, 15_000);
  } else {
    p.seekTo(debut / 1000);
    changer({ verset, position: debut });
  }
  p.loop = lectureCoran().repeter;
  p.play();
}

export function lectureOuPause() {
  if (!lecteur || !etat.sourate) return;
  if (lecteur.playing) lecteur.pause();
  else lecteur.play();
}

export function allerAuVerset(decalage: -1 | 1) {
  const numero = etat.sourate;
  if (!numero) return;
  const { versets } = contenuSourate(numero);
  // Précédent : revient au début du verset en cours s'il a commencé depuis plus de 2 s.
  const enCours = versets[etat.verset - 1];
  const cible = decalage === -1 && etat.position - enCours.debut > 2000 ? etat.verset : etat.verset + decalage;
  if (cible < 1) return ecouter(numero, 1);
  if (cible > versets.length) return numero < NB_SOURATES ? ecouter(numero + 1, 1) : undefined;
  ecouter(numero, cible);
}

export function chercher(ms: number) {
  if (!lecteur || !etat.sourate) return;
  lecteur.seekTo(ms / 1000);
  changer({ position: ms, verset: versetA(contenuSourate(etat.sourate), ms) });
}

/** Applique le réglage « répéter la sourate » au lecteur en cours. */
export function appliquerRepeter(repeter: boolean) {
  if (lecteur) lecteur.loop = repeter;
}

export function arreter() {
  clearTimeout(delaiErreur);
  positionEnAttente = null;
  if (lecteur) {
    lecteur.pause();
    lecteur.clearLockScreenControls();
  }
  changer(ARRET);
}
