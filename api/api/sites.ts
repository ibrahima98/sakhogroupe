import { sql } from '../lib/db.js';
import { CACHE_PUBLIC, json, options, securise } from '../lib/http.js';
import { SITES } from '../lib/sites.js';

/** GET /api/sites : les sites, leur fiche de présentation et l'état de leur dernière synchro. */
export function GET() {
  return securise(async () => {
    const etats = await sql<
      {
        slug: string;
        derniere_synchro: Date | null;
        derniere_erreur: string | null;
        titre: string | null;
        description: string | null;
        image: string | null;
        email: string | null;
        telephone: string | null;
      }[]
    >`
    select slug, derniere_synchro, derniere_erreur, titre, description, image, email, telephone from sites
  `;
    const parSlug = new Map(etats.map((e) => [e.slug, e]));
    return json(
      SITES.map(({ slug, nom, url, rubrique }) => {
        const e = parSlug.get(slug);
        return {
          slug,
          nom,
          url,
          rubrique,
          titre: e?.titre ?? null,
          description: e?.description ?? null,
          image: e?.image ?? null,
          email: e?.email ?? null,
          telephone: e?.telephone ?? null,
          derniere_synchro: e?.derniere_synchro ?? null,
          disponible: !e?.derniere_erreur,
        };
      }),
      { cache: CACHE_PUBLIC },
    );
  });
}

export const OPTIONS = options;
