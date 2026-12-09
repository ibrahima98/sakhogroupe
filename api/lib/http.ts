// Lecture publique en GET : l'app (et sa version web) peut appeler l'API depuis n'importe
// quelle origine. Aucune donnée personnelle n'est servie, aucun cookie n'est utilisé.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

// En-têtes de sécurité recommandés par l'OWASP pour une API JSON.
const SECURITE = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
};

/**
 * Cache des réponses publiques sur le CDN Vercel : 30 min, puis la dernière réponse reste
 * servie aussitôt (jusqu'à 1 jour) pendant sa mise à jour en arrière-plan. Les contenus ne
 * changent qu'à la synchro quotidienne ou à l'ajout d'un livre : le serveur et la base ne
 * sont presque jamais réveillés pendant qu'un utilisateur attend.
 */
export const CACHE_PUBLIC = 'public, s-maxage=1800, stale-while-revalidate=86400';

export function json(data: unknown, init: { status?: number; cache?: string } = {}) {
  return new Response(JSON.stringify(data), {
    status: init.status ?? 200,
    headers: { ...CORS, ...SECURITE, 'Cache-Control': init.cache ?? 'no-store' },
  });
}

export function options() {
  return new Response(null, { status: 204, headers: { ...CORS, ...SECURITE } });
}

/** Réponse d'erreur sans détail interne (pas de message SQL ni de pile d'appels). */
export function erreur(status: number, message: string) {
  return json({ erreur: message }, { status });
}

/**
 * Exécute un gestionnaire et transforme toute exception en 500 générique : le détail
 * reste dans les journaux du serveur (OWASP : pas de fuite d'informations).
 */
export async function securise(gestionnaire: () => Promise<Response>): Promise<Response> {
  try {
    return await gestionnaire();
  } catch (e) {
    console.error(e);
    return erreur(500, 'Erreur interne du serveur.');
  }
}
