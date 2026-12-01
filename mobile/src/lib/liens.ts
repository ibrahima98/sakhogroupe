import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

/**
 * Ouverture des liens venant des sites tiers (OWASP MASVS-PLATFORM) : https uniquement
 * (http est converti), dans le navigateur intégré. Tout autre schéma (javascript:,
 * intent:, file:…) est ignoré.
 */
export function lienSur(brut: string | null | undefined): string | null {
  if (!brut) return null;
  try {
    const url = new URL(brut.trim());
    if (url.protocol === 'http:') url.protocol = 'https:';
    return url.protocol === 'https:' && url.hostname ? url.toString() : null;
  } catch {
    return null;
  }
}

export function ouvrirLien(brut: string | null | undefined) {
  const url = lienSur(brut);
  if (url) WebBrowser.openBrowserAsync(url).catch(() => {});
}

/** Appel téléphonique : seuls les chiffres et le « + » sont transmis. */
export function appeler(telephone: string) {
  const numero = telephone.replace(/[^\d+]/g, '');
  if (/^\+?\d{6,15}$/.test(numero)) Linking.openURL(`tel:${numero}`).catch(() => {});
}

/** E-mail : adresse au format strict, sans paramètres ajoutés. */
export function ecrire(email: string) {
  if (/^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,24}$/.test(email)) {
    Linking.openURL(`mailto:${email}`).catch(() => {});
  }
}
