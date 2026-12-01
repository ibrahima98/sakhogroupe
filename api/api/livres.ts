import { sql } from '../lib/db.js';
import { erreur, json, options, securise } from '../lib/http.js';
import { lirePagination, paginee } from '../lib/pagination.js';

type Ligne = {
  id: string;
  nom: string;
  titre_arabe: string | null;
  auteur: string | null;
  description: string | null;
  langues: string[];
  rubrique: string | null;
  pdf_url: string;
  couverture_url: string | null;
  nb_pages: number | null;
  taille: number | null;
  updated_at: Date;
  total: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/livres?page=2&par_page=12&q=omra  — une page des livres publiés, dans l'ordre choisi
 *   par l'administrateur, avec recherche (titre, titre arabe, auteur, thème, résumé).
 * GET /api/livres?id=<uuid>                   — un seul livre (ouverture depuis un lien ou un favori).
 * Les fichiers déposés sur le serveur ont une adresse relative, complétée ici par l'origine.
 */
export function GET(request: Request) {
  return securise(async () => {
    const url = new URL(request.url);
    const params = url.searchParams;
    const absolue = (lien: string | null) => (lien === null ? null : new URL(lien, url.origin).href);

    const id = params.get('id');
    if (id !== null && !UUID.test(id)) return erreur(400, 'Identifiant invalide.');
    const q = (params.get('q') ?? '').trim();
    if (q.length > 60) return erreur(400, 'Recherche trop longue.');
    const { page, parPage, decalage } = lirePagination(params);
    // Les caractères spéciaux de LIKE sont cherchés tels quels.
    const motif = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

    const lignes = await sql<Ligne[]>`
      select l.id, l.nom, l.titre_arabe, l.auteur, l.description, l.langues, r.nom as rubrique,
             l.pdf_url, l.couverture_url, l.nb_pages, l.taille, l.updated_at,
             count(*) over ()::int as total
      from livres l
      left join rubriques r on r.id = l.rubrique_id
      where l.statut = 'publie'
        ${id ? sql`and l.id = ${id}` : sql``}
        ${
          q
            ? sql`and unaccent(lower(concat_ws(' ', l.nom, l.titre_arabe, l.auteur, r.nom, l.description)))
                  like unaccent(lower(${motif}))`
            : sql``
        }
      order by l.ordre, l.created_at desc
      limit ${parPage} offset ${decalage}
    `;
    const livres = lignes.map((l) => ({
      id: l.id,
      titre: l.nom,
      titre_arabe: l.titre_arabe,
      auteur: l.auteur,
      description: l.description,
      langues: l.langues,
      rubrique: l.rubrique,
      pdf: absolue(l.pdf_url),
      couverture: absolue(l.couverture_url),
      pages: l.nb_pages,
      taille: l.taille,
      // Change quand l'administrateur remplace le PDF : l'app retélécharge alors le livre.
      version: l.updated_at.toISOString(),
    }));
    // Au-delà de la dernière page, la fenêtre ne donne pas le total : l'app revient alors en page 1.
    const total = lignes[0]?.total ?? 0;
    return json(paginee(livres, total, page, parPage), {
      cache: 'public, s-maxage=300, stale-while-revalidate=3600',
    });
  });
}

export const OPTIONS = options;
