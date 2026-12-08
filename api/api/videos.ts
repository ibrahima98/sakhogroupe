import { erreur, json, options, securise } from '../lib/http.js';

// Chaînes YouTube de la communauté (même liste que l'app, src/lib/videos.ts).
const CHAINES = [
  { id: 'seneinfo', nom: 'Seneinfo International', channelId: 'UC9ZqT3a8LesM1UEmhVoUoNA' },
  { id: 'tidjanitelevision', nom: 'Tidjani Television', channelId: 'UCYEwXSXVKBFrazxGMHUF0qw' },
];

type Video = { id: string; chaine: string; nomChaine: string; titre: string; date: string; miniature: string };

const ID_VIDEO = /^[\w-]{11}$/;

/** Texte d'une balise XML simple (sans attributs imbriqués), entités courantes décodées. */
function balise(xml: string, nom: string) {
  const brut = xml.match(new RegExp(`<${nom}>([\\s\\S]*?)</${nom}>`))?.[1] ?? '';
  return brut
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

/** Flux public d'une chaîne (15 dernières vidéos), sans clé API. */
async function videosChaine(chaine: (typeof CHAINES)[number]): Promise<Video[]> {
  const reponse = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${chaine.channelId}`, {
    signal: AbortSignal.timeout(8_000),
  });
  if (!reponse.ok) throw new Error(`Flux YouTube ${chaine.id} : ${reponse.status}`);
  const xml = await reponse.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, entree]) => {
    const id = balise(entree, 'yt:videoId');
    if (!ID_VIDEO.test(id)) return [];
    return [
      {
        id,
        chaine: chaine.id,
        nomChaine: chaine.nom,
        titre: balise(entree, 'title').slice(0, 200),
        date: balise(entree, 'published'),
        // Miniature servie par YouTube (16:9), plus légère que celle du flux.
        miniature: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
      },
    ];
  });
}

/**
 * GET /api/videos?chaine=seneinfo&limite=10 : dernières vidéos des chaînes YouTube,
 * de la plus récente à la plus ancienne. Rien n'est stocké : le flux est relu au plus
 * toutes les 30 minutes (cache Vercel).
 */
export function GET(request: Request) {
  return securise(async () => {
    const params = new URL(request.url).searchParams;
    const filtre = params.get('chaine');
    const chaines = filtre ? CHAINES.filter((c) => c.id === filtre) : CHAINES;
    if (chaines.length === 0) return erreur(400, 'Chaîne inconnue.');
    const limite = Math.min(Math.max(Math.trunc(Number(params.get('limite'))) || 10, 1), 30);

    // Une chaîne indisponible n'empêche pas d'afficher les autres.
    const resultats = await Promise.allSettled(chaines.map(videosChaine));
    const videos = resultats.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
    if (videos.length === 0 && resultats.some((r) => r.status === 'rejected')) {
      return erreur(502, 'Vidéos indisponibles pour le moment.');
    }
    videos.sort((a, b) => b.date.localeCompare(a.date));
    return json(videos.slice(0, limite), { cache: 'public, s-maxage=1800, stale-while-revalidate=3600' });
  });
}

export const OPTIONS = options;
