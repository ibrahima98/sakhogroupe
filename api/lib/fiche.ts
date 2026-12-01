/**
 * Fiche de présentation d'un site : titre, description, image, e-mail et
 * téléphone, lus sur sa page d'accueil publique (balises meta, liens mailto:/tel:).
 */
import { decoderEntites, urlSure } from './adapters.js';

export type Fiche = {
  titre: string | null;
  description: string | null;
  image: string | null;
  email: string | null;
  telephone: string | null;
};

// seneinfo.net sert une page d'accueil de plus de 40 Mo : on lit au plus 1,5 Mo.
const TAILLE_MAX = 1_500_000;
const TIMEOUT_MS = 15_000;

/** Lit le début d'une page HTML, sans dépasser TAILLE_MAX. */
async function debutDePage(url: string): Promise<string> {
  const reponse = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SakhoGroupBot/1.0)' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: 'follow',
  });
  if (!reponse.ok || !reponse.body) throw new Error(`${url} : HTTP ${reponse.status}`);
  const lecteur = reponse.body.getReader();
  const decodeur = new TextDecoder();
  let html = '';
  while (html.length < TAILLE_MAX) {
    const { done, value } = await lecteur.read();
    if (done) break;
    html += decodeur.decode(value, { stream: true });
  }
  await lecteur.cancel().catch(() => {});
  return html;
}

function meta(html: string, ...noms: string[]): string | null {
  for (const nom of noms) {
    const m =
      html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${nom}["'][^>]*content=["']([^"']*)["']`, 'i')) ??
      html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${nom}["']`, 'i'));
    const valeur = m && decoderEntites(m[1]).trim();
    if (valeur) return valeur;
  }
  return null;
}

const EMAILS_IGNORES = /example\.|sentry|wixpress|godaddy|wordpress|@2x|\.(png|jpe?g|gif|webp|svg)$/i;

function trouverEmail(html: string): string | null {
  const lien = html.match(/href=["']mailto:([^"'?]+)/i)?.[1];
  if (lien && !EMAILS_IGNORES.test(lien)) return decodeURIComponent(lien).trim();
  const texte = html.replace(/<[^>]+>/g, ' ');
  const candidat = texte.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)?.find((e) => !EMAILS_IGNORES.test(e));
  return candidat ?? null;
}

function trouverTelephone(html: string): string | null {
  const lien = html.match(/href=["']tel:([^"']+)/i)?.[1];
  if (lien) return decodeURIComponent(lien).trim();
  const texte = decoderEntites(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '));
  // Formats nord-américains « (718) 448-5252 » et sénégalais « +221 77 123 45 67 ».
  return (
    texte.match(/\(\d{3}\)\s?\d{3}-\d{4}/)?.[0] ??
    texte.match(/\+221[\s.]?\d{2}[\s.]?\d{3}[\s.]?\d{2}[\s.]?\d{2}/)?.[0] ??
    null
  );
}

function absolu(url: string, base: string): string {
  try {
    return new URL(url.startsWith('//') ? 'https:' + url : url, base).toString();
  } catch {
    return url;
  }
}

/** « Home | Almadina University » → « Almadina University ». */
function nettoyerTitre(brut: string): string {
  const parties = decoderEntites(brut)
    .split(/\s+[|–-]\s+/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(home|accueil)$/i.test(p));
  return parties[0] ?? brut.trim();
}

/** Premier paragraphe qui ressemble à une vraie phrase de présentation. */
function premierParagraphe(html: string): string | null {
  for (const m of html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const texte = decoderEntites(m[1].replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    if (texte.length >= 60 && texte.length <= 400 && !/cookie|copyright|©/i.test(texte)) return texte;
  }
  return null;
}

/** Logo du site, à défaut d'image de partage. */
function logo(html: string): string | null {
  return (
    html.match(/<img[^>]+src=["']([^"']*logo[^"']*)["']/i)?.[1] ??
    html.match(/<link[^>]+rel=["'](?:apple-touch-icon|icon)["'][^>]*href=["']([^"']+)["']/i)?.[1] ??
    null
  );
}

// Contacts lus sur un site tiers : format strict avant d'en faire des liens mailto: / tel:.
function emailValide(email: string | null): string | null {
  return email && /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,24}$/.test(email) ? email : null;
}

function telephoneValide(telephone: string | null): string | null {
  return telephone && /^[+\d][\d\s().-]{5,24}$/.test(telephone.trim()) ? telephone.trim() : null;
}

export function lireFiche(html: string, base: string): Fiche {
  const titre = meta(html, 'og:site_name', 'og:title') ?? html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? null;
  const partage = meta(html, 'og:image', 'twitter:image');
  // Image de partage générique (« blank.jpg » de WordPress) : on prend le logo.
  const image = partage && !/blank\.(jpe?g|png|gif)/i.test(partage) ? partage : logo(html);
  return {
    titre: titre ? nettoyerTitre(titre) : null,
    description: meta(html, 'og:description', 'description', 'twitter:description') ?? premierParagraphe(html),
    image: image ? urlSure(absolu(decoderEntites(image), base)) : null,
    email: emailValide(trouverEmail(html)),
    telephone: telephoneValide(trouverTelephone(html)),
  };
}

export async function recupererFiche(url: string): Promise<Fiche> {
  return lireFiche(await debutDePage(url), url);
}
