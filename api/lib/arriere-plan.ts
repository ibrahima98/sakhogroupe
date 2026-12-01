/**
 * Poursuit une tâche après l'envoi de la réponse (équivalent de `waitUntil` de
 * @vercel/functions, sans ce paquet ni ses dépendances vulnérables).
 * Vercel expose le contexte de la requête via ce symbole global ; hors Vercel
 * (serveur local), la tâche s'exécute simplement en tâche de fond.
 */
const CONTEXTE = Symbol.for('@vercel/request-context');

type Contexte = { waitUntil?: (tache: Promise<unknown>) => void };

export function enArrierePlan(tache: Promise<unknown>) {
  const promesse = tache.catch(() => {});
  const contexte = (globalThis as Record<symbol, { get?: () => Contexte } | undefined>)[CONTEXTE]?.get?.();
  contexte?.waitUntil?.(promesse);
}
