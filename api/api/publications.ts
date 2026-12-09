import type { Publication, Rubrique } from '../lib/adapters.js';
import { sql } from '../lib/db.js';
import { enArrierePlan } from '../lib/arriere-plan.js';
import { erreur, json, options, securise } from '../lib/http.js';
import { lirePagination, paginee } from '../lib/pagination.js';
import { SITES } from '../lib/sites.js';
import { synchroniser, synchroPerimee } from '../lib/sync.js';

const RUBRIQUES: Rubrique[] = ['actualite', 'cours', 'voyage'];
const TYPES = ['video', 'image'] as const;
const SLUGS = new Set(SITES.map((s) => s.slug));

/**
 * GET /api/publications?site=seneinfo.net&rubrique=actualite,voyage&type=video&limite=20
 * Dernières publications, de la plus récente à la plus ancienne.
 * Avec `page` (et `par_page`) : réponse paginée { elements, total, page, par_page, pages }
 * pour les listes complètes ; sans, la liste simple des `limite` dernières (carrousels).
 */
export function GET(request: Request) {
  return securise(async () => {
    const params = new URL(request.url).searchParams;

    // Validation stricte des paramètres (liste blanche) : tout le reste est refusé.
    const site = params.get('site');
    if (site !== null && !SLUGS.has(site)) return erreur(400, 'Site inconnu.');
    const brut = params.get('rubrique');
    const rubriques =
      brut === null ? RUBRIQUES : brut.split(',').filter((r): r is Rubrique => RUBRIQUES.includes(r as Rubrique));
    if (rubriques.length === 0) return erreur(400, 'Rubrique inconnue.');
    const type = params.get('type');
    if (type !== null && !TYPES.includes(type as (typeof TYPES)[number])) return erreur(400, 'Type inconnu.');
    const limite = Math.min(Math.max(Math.trunc(Number(params.get('limite'))) || 20, 1), 50);

    // Rafraîchit les sites en arrière-plan si la dernière synchro date de plus de 15 min
    // (le cron Vercel du plan gratuit ne tourne qu'une fois par jour).
    if (await synchroPerimee()) enArrierePlan(synchroniser());

    const pagine = params.has('page');
    const { page, parPage, decalage } = lirePagination(params);

    // distinct on : une même vidéo intégrée à deux sites n'apparaît qu'une fois.
    const lignes = await sql<(Publication & { total: number })[]>`
    select *, count(*) over ()::int as total from (
      select distinct on (coalesce(media_url, id))
        id, site, type, rubrique, titre, affiche, media_url, duree, date, url
      from publications
      where rubrique in ${sql(rubriques)}
        ${site ? sql`and site = ${site}` : sql``}
        ${type ? sql`and type = ${type}` : sql``}
      order by coalesce(media_url, id), date desc
    ) p
    order by date desc
    limit ${pagine ? parPage : limite} offset ${pagine ? decalage : 0}
  `;
    const publications = lignes.map(({ total: _, ...p }) => p);
    // Actualités : 5 min sur le CDN (les autres routes gardent CACHE_PUBLIC, 30 min).
    const cache = { cache: 'public, s-maxage=300, stale-while-revalidate=86400' };
    if (!pagine) return json(publications, cache);
    // Au-delà de la dernière page, la fenêtre ne donne pas le total : on n'y renvoie que des pages vides.
    return json(paginee(publications, lignes[0]?.total ?? 0, page, parPage), cache);
  });
}

export const OPTIONS = options;
