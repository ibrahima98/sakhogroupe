import { type Paginee, useApi } from '@/lib/api';

export type Rubrique = 'actualite' | 'cours' | 'voyage';

/** Format unique des publications (format_publication.json, plus la rubrique). */
export type Publication = {
  id: string;
  site: string;
  type: 'video' | 'image';
  rubrique: Rubrique;
  titre: string;
  affiche: string | null;
  media_url: string | null;
  duree: string | null;
  date: string;
  url: string;
};

type Options = { site?: string; rubriques?: Rubrique[]; type?: Publication['type']; limite?: number };

/** Dernières publications, de la plus récente à la plus ancienne, avec cache hors ligne. */
export function usePublications({ site, rubriques, type, limite = 20 }: Options = {}) {
  const etat = useApi<Publication[]>('/api/publications', { site, rubrique: rubriques?.join(','), type, limite });
  return { ...etat, publications: etat.donnees ?? [] };
}

/** Liste complète, page par page (écrans Publications, Cours, Voyage). */
export function usePublicationsPaginees({
  site,
  rubriques,
  type,
  page,
  parPage,
}: Omit<Options, 'limite'> & { page: number; parPage: number }) {
  const etat = useApi<Paginee<Publication>>('/api/publications', {
    site,
    rubrique: rubriques?.join(','),
    type,
    page,
    par_page: parPage,
  });
  return {
    ...etat,
    publications: etat.donnees?.elements ?? [],
    total: etat.donnees?.total ?? 0,
    pages: etat.donnees?.pages ?? 1,
  };
}

const NOMS_SITES: Record<string, string> = {
  'tijanizawiya.com': 'Tijanizawiya.com',
  'almadinauniversity.com': 'Almadinauniversity.com',
  'icfaonline.com': 'Icfaonline.com',
  'almadinatravel.net': 'Almadinatravel.net',
  'seneinfo.net': 'SeneInfo.net',
};

export function nomSite(slug: string) {
  return NOMS_SITES[slug] ?? slug;
}

/** « Il y a 2 h », « Hier », « 13 oct. »… */
export function dateRelative(iso: string, maintenant = new Date()): string {
  const date = new Date(iso);
  const minutes = Math.floor((maintenant.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return `Il y a ${heures} h`;
  if (heures < 48) return 'Hier';
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
