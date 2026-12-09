import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Connexions mobiles parfois faibles : on retente avant d'afficher une erreur.
const DELAI_MS = 12_000; // par tentative
const ATTENTES_MS = [800, 2_000]; // avant la 2e puis la 3e tentative

/** Codes passagers (délai dépassé, surcharge, passerelle) qui valent une nouvelle tentative. */
const CODES_A_RETENTER = new Set([408, 425, 429, 500, 502, 503, 504]);

class ErreurApi extends Error {
  constructor(
    message: string,
    readonly aRetenter: boolean,
  ) {
    super(message);
  }
}

const attendre = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function tentative<T>(url: string): Promise<T> {
  const controleur = new AbortController();
  const minuterie = setTimeout(() => controleur.abort(), DELAI_MS);
  try {
    const reponse = await fetch(url, { signal: controleur.signal });
    if (!reponse.ok) {
      throw new ErreurApi(`Erreur du serveur (${reponse.status}).`, CODES_A_RETENTER.has(reponse.status));
    }
    return (await reponse.json()) as T;
  } catch (e) {
    if (e instanceof ErreurApi) throw e;
    // Délai dépassé ou pas de réseau : passager par nature.
    const message = controleur.signal.aborted ? 'Le serveur met trop de temps à répondre.' : 'Connexion impossible.';
    throw new ErreurApi(message, true);
  } finally {
    clearTimeout(minuterie);
  }
}

/** GET sur l'API Vercel (dossier api/ du projet), avec jusqu'à 3 tentatives. */
export async function apiGet<T>(chemin: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  if (!API_URL) throw new Error('Serveur non configuré (EXPO_PUBLIC_API_URL manquant).');
  // MASVS-NETWORK : en production, l'API n'est appelée qu'en https.
  if (!__DEV__ && !API_URL.startsWith('https://')) throw new Error('Adresse du serveur non sécurisée.');
  const url = new URL(chemin, API_URL);
  for (const [cle, valeur] of Object.entries(params)) {
    if (valeur !== undefined) url.searchParams.set(cle, String(valeur));
  }

  for (let i = 0; ; i++) {
    try {
      return await tentative<T>(url.toString());
    } catch (e) {
      const derniere = i >= ATTENTES_MS.length;
      if (derniere || !(e instanceof ErreurApi) || !e.aRetenter) throw e;
      await attendre(ATTENTES_MS[i]);
    }
  }
}

export type EtatApi<T> = {
  donnees: T | null;
  chargement: boolean;
  erreur: string | null;
  /** true quand on affiche la dernière réponse gardée en mémoire (hors ligne). */
  depuisCache: boolean;
};

type Params = Record<string, string | number | undefined>;

// Réponse gardée moins de 15 min : réutilisée telle quelle, sans appel réseau (données mobiles).
const FRAICHEUR_MS = 15 * 60_000;
// Les publications des sites changent plus souvent : 5 min suffisent à éviter les appels inutiles.
const FRAICHEUR_PAR_ROUTE: Record<string, number> = { '/api/publications': 5 * 60_000 };

type Memoire<T> = { date: number; donnees: T };

async function lireMemoire<T>(cle: string): Promise<Memoire<T> | null> {
  try {
    const brut = await AsyncStorage.getItem(`api:${cle}`);
    if (!brut) return null;
    const lu = JSON.parse(brut) as Memoire<T> | T;
    // Ancien format (réponse seule, sans date) : considérée comme périmée.
    return lu && typeof lu === 'object' && 'date' in lu && 'donnees' in lu ? lu : { date: 0, donnees: lu as T };
  } catch {
    return null;
  }
}

/**
 * Réponse récente gardée sur le téléphone, sinon appel à l'API ; en cas d'échec, renvoie la
 * dernière réponse réussie. `forcer` (tirer pour actualiser) ignore la réponse récente.
 */
async function chargerAvecCache<T>(cle: string, forcer = false): Promise<EtatApi<T>> {
  const { chemin, params } = JSON.parse(cle) as { chemin: string; params: Params };
  const memoire = await lireMemoire<T>(cle);
  const fraicheur = FRAICHEUR_PAR_ROUTE[chemin] ?? FRAICHEUR_MS;
  if (!forcer && memoire && Date.now() - memoire.date < fraicheur) {
    return { donnees: memoire.donnees, chargement: false, erreur: null, depuisCache: false };
  }
  try {
    const donnees = await apiGet<T>(chemin, params);
    const aGarder: Memoire<T> = { date: Date.now(), donnees };
    AsyncStorage.setItem(`api:${cle}`, JSON.stringify(aGarder)).catch(() => {});
    return { donnees, chargement: false, erreur: null, depuisCache: false };
  } catch (e) {
    const erreur = e instanceof Error ? e.message : String(e);
    return { donnees: memoire?.donnees ?? null, chargement: false, erreur, depuisCache: !!memoire };
  }
}

/** Réponse paginée de l'API (livres, publications…). */
export type Paginee<T> = { elements: T[]; total: number; page: number; par_page: number; pages: number };

/** Charge une route de l'API avec mémoire hors ligne et actualisation manuelle. */
export function useApi<T>(chemin: string, params: Params = {}) {
  // Clé stable : un objet recréé à chaque rendu ne doit pas relancer le chargement.
  const cle = JSON.stringify({ chemin, params });
  const [etat, setEtat] = useState<EtatApi<T> & { cle: string }>({
    donnees: null,
    chargement: true,
    erreur: null,
    depuisCache: false,
    cle,
  });

  const actualiser = useCallback(async () => {
    setEtat((e) => ({ ...e, chargement: true, erreur: null }));
    setEtat({ ...(await chargerAvecCache<T>(cle, true)), cle });
  }, [cle]);

  useEffect(() => {
    let annule = false;
    chargerAvecCache<T>(cle).then((nouvelEtat) => {
      if (!annule) setEtat({ ...nouvelEtat, cle });
    });
    return () => {
      annule = true;
    };
  }, [cle]);

  const { cle: cleChargee, ...reste } = etat;
  // Autre page ou autre filtre demandé : les données affichées sont celles de la requête précédente.
  const perimees = cleChargee !== cle;
  return { ...reste, chargement: reste.chargement || perimees, perimees, actualiser };
}
