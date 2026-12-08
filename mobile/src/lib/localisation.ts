import * as Location from 'expo-location';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { modifierPreferences, preferences } from '@/lib/preferences';
import type { Lieu } from '@/lib/prayer';

/**
 * Position actuelle pour le calcul des prières. Elle reste sur le téléphone.
 * Lève une erreur lisible si l'autorisation est refusée.
 */
export async function lieuActuel(): Promise<Lieu> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw new Error('Autorisation de localisation refusée. Choisissez une ville.');

  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 60 * 60_000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  const { latitude, longitude } = position.coords;

  let nom = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
  try {
    const [adresse] = await Location.reverseGeocodeAsync({ latitude, longitude });
    const ville = adresse?.city ?? adresse?.subregion ?? adresse?.region;
    if (ville) nom = adresse?.country ? `${ville}, ${adresse.country}` : ville;
  } catch {
    // Pas de nom de ville (hors ligne, web…) : on garde les coordonnées.
  }
  return { nom, latitude, longitude };
}

// Position relue au plus une fois par demi-heure (retour dans l'app, voyage…).
const INTERVALLE = 30 * 60_000;
let derniereMaj = 0;
let enCours = false;

/**
 * Demande explicite (présentation du premier lancement) : autorisation puis position.
 * Renvoie le lieu trouvé, ou null si l'utilisateur refuse ou si la position est introuvable.
 */
export async function activerPosition(): Promise<Lieu | null> {
  try {
    const lieu = await lieuActuel();
    derniereMaj = Date.now();
    modifierPreferences({ lieu, lieuGps: true, lieuChoisi: false });
    return lieu;
  } catch {
    return null;
  }
}

async function suivrePosition(demander: boolean) {
  await preferences.charge;
  const { lieuGps, lieuChoisi } = preferences.get();
  // Une ville choisie à la main reste en place ; sinon les prières suivent la position.
  if (lieuChoisi && !lieuGps) return;
  if (enCours || Date.now() - derniereMaj < INTERVALLE) return;
  enCours = true;
  try {
    const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
    // La demande d'autorisation ne se fait que depuis les écrans qui affichent les prières ; un refus n'est jamais
    // redemandé : Dakar (ou la dernière position) reste affiché.
    if (status !== 'granted' && (!demander || !canAskAgain)) return;
    const lieu = await lieuActuel();
    derniereMaj = Date.now();
    modifierPreferences({ lieu, lieuGps: true });
  } catch {
    // Refus ou position introuvable : le lieu actuel est gardé, le choix reste possible à la main.
  } finally {
    enCours = false;
  }
}

/**
 * Au lancement puis à chaque retour dans l'app : les heures de prière suivent la position du
 * téléphone, sauf si l'utilisateur a choisi une ville.
 * `demander` (accueil, prières) : la première fois, iOS / Android demandent l'autorisation ;
 * ailleurs, la position n'est relue que si elle a déjà été autorisée.
 */
export function usePositionAutomatique({ demander = false } = {}) {
  useEffect(() => {
    suivrePosition(demander);
    const abonnement = AppState.addEventListener('change', (etat) => etat === 'active' && suivrePosition(demander));
    return () => abonnement.remove();
  }, [demander]);
}
