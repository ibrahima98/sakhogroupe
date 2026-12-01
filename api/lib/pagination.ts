/** Réponse paginée commune : une page d'éléments et de quoi afficher « Page 2 sur 9 ». */
export type Paginee<T> = { elements: T[]; total: number; page: number; par_page: number; pages: number };

const PAGE_MAX = 10_000;

/**
 * Lit `page` (1 par défaut) et `par_page` (bornée à 1–50) : jamais de requête démesurée
 * (OWASP API4, consommation de ressources).
 */
export function lirePagination(params: URLSearchParams, parDefaut = 12) {
  const entier = (cle: string) => Math.trunc(Number(params.get(cle)));
  const page = Math.min(Math.max(entier('page') || 1, 1), PAGE_MAX);
  const parPage = Math.min(Math.max(entier('par_page') || parDefaut, 1), 50);
  return { page, parPage, decalage: (page - 1) * parPage };
}

export function paginee<T>(elements: T[], total: number, page: number, parPage: number): Paginee<T> {
  return { elements, total, page, par_page: parPage, pages: Math.max(1, Math.ceil(total / parPage)) };
}
