import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Page HTML du lecteur de livres : pdf.js (embarqué dans l'application) dessine le PDF page par
 * page dans une WebView (iframe sur le web). Elle échange des messages JSON avec l'écran :
 *   écran → lecteur : ouvrir, page, zoom, nuit
 *   lecteur → écran : pret, charge, page, erreur
 */
export type CommandeLecteur =
  | { type: 'ouvrir'; donnees?: string; octets?: ArrayBuffer; page: number }
  | { type: 'page'; page: number }
  | { type: 'zoom'; zoom: number }
  | { type: 'nuit'; nuit: boolean };

export type MessageLecteur =
  | { type: 'pret' }
  | { type: 'charge'; pages: number }
  | { type: 'page'; page: number }
  | { type: 'erreur'; message: string };

export const ZOOMS = [1, 1.5, 2, 3] as const;

let sources: Promise<{ pdfjs: string; worker: string }> | null = null;

/** Code de pdf.js, lu une seule fois depuis les ressources de l'application. */
function sourcesPdfjs() {
  sources ??= (async () => {
    /* eslint-disable @typescript-eslint/no-require-imports -- ressources Metro (assets/lecteur) */
    const [pdfjs, worker] = await Asset.loadAsync([
      require('../../assets/lecteur/pdf.min.mjs.txt'),
      require('../../assets/lecteur/pdf.worker.min.mjs.txt'),
    ]);
    /* eslint-enable @typescript-eslint/no-require-imports */
    const lire = (a: Asset) =>
      Platform.OS === 'web' ? fetch(a.uri).then((r) => r.text()) : new File(a.localUri ?? a.uri).text();
    return { pdfjs: await lire(pdfjs), worker: await lire(worker) };
  })().catch((e) => {
    sources = null;
    throw e;
  });
  return sources;
}

/** Texte JS inclus sans risque dans une balise <script> (pas de « </script> » prématuré). */
const enChaine = (texte: string) => JSON.stringify(texte).replace(/<\//g, '<\\/');

/**
 * Le lecteur ne se connecte à rien : le PDF lui est transmis par l'écran (base64 depuis le fichier
 * téléchargé sur le téléphone, octets téléchargés par la page sur le web).
 */
export async function htmlLecteur({ nuit }: { nuit: boolean }) {
  const { pdfjs, worker } = await sourcesPdfjs();
  return `<!doctype html>
<html lang="fr"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src blob: data:; font-src blob: data:; connect-src blob: data:">
<style>
  :root { --fond: #EFE7D6; --ombre: rgba(13, 58, 45, .12); }
  body.nuit { --fond: #0F1F1A; --ombre: rgba(0, 0, 0, .5); }
  html, body { margin: 0; background: var(--fond); -webkit-tap-highlight-color: transparent; }
  body { overflow-x: auto; }
  #pages { margin: 0 auto; padding: 12px 8px 24px; box-sizing: border-box; }
  .page { position: relative; width: 100%; margin: 0 auto 12px; background: #fff; border-radius: 4px;
          box-shadow: 0 2px 10px var(--ombre); overflow: hidden; }
  .page canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
  body.nuit .page { background: #1d2a26; }
  body.nuit .page canvas { filter: invert(.88) hue-rotate(180deg); }
</style>
</head>
<body class="${nuit ? 'nuit' : ''}">
<div id="pages"></div>
<script>
(() => {
  const PDFJS = ${enChaine(pdfjs)};
  const WORKER = ${enChaine(worker)};
  const blobJs = (code) => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  const envoyer = (message) => {
    const texte = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(texte);
    else if (window.parent !== window) window.parent.postMessage(texte, '*');
  };

  const conteneur = document.getElementById('pages');
  let doc = null, formats = [], zoom = 1, pageCourante = 1;
  const dessinees = new Map();

  function largeurBase() {
    return Math.min(document.documentElement.clientWidth - 16, 920);
  }

  function disposer() {
    conteneur.style.width = Math.round(largeurBase() * zoom + 16) + 'px';
  }

  async function dessiner(n) {
    const div = conteneur.children[n - 1];
    if (!div || dessinees.has(n)) return;
    const canvas = document.createElement('canvas');
    dessinees.set(n, canvas);
    try {
      const page = await doc.getPage(n);
      // Netteté de l'écran (Retina) sans dépasser ce que la mémoire d'un téléphone supporte.
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
      const largeur = div.clientWidth * ratio;
      const vue = page.getViewport({ scale: Math.min(largeur / page.getViewport({ scale: 1 }).width, 6) });
      canvas.width = Math.floor(vue.width);
      canvas.height = Math.floor(vue.height);
      if (dessinees.get(n) !== canvas) return;
      div.appendChild(canvas);
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: vue }).promise;
    } catch (e) {
      if (dessinees.get(n) === canvas) dessinees.delete(n);
    }
  }

  function effacer(n) {
    const canvas = dessinees.get(n);
    if (!canvas) return;
    dessinees.delete(n);
    canvas.width = canvas.height = 0;
    canvas.remove();
  }

  // Seules les pages proches de l'écran sont dessinées : la mémoire reste stable sur les longs livres.
  const observateur = new IntersectionObserver((entrees) => {
    for (const e of entrees) {
      const n = Number(e.target.dataset.n);
      if (e.isIntersecting) dessiner(n);
      else effacer(n);
    }
  }, { rootMargin: '150% 0px' });

  function pageAuCentre() {
    const y = window.scrollY + window.innerHeight * 0.35;
    const enfants = conteneur.children;
    let bas = 0, haut = enfants.length - 1;
    while (bas < haut) {
      const m = Math.ceil((bas + haut) / 2);
      if (enfants[m].offsetTop <= y) bas = m; else haut = m - 1;
    }
    return bas + 1;
  }

  let attente = false;
  window.addEventListener('scroll', () => {
    // Vue masquée ou pas encore mise en page : aucune page n'est lue, rien à enregistrer.
    if (attente || !doc || !window.innerHeight || !conteneur.offsetHeight) return;
    attente = true;
    requestAnimationFrame(() => {
      attente = false;
      const n = pageAuCentre();
      if (n !== pageCourante) { pageCourante = n; envoyer({ type: 'page', page: n }); }
    });
  }, { passive: true });

  function allerA(n, fraction = 0) {
    const div = conteneur.children[Math.min(Math.max(n, 1), formats.length) - 1];
    if (div) window.scrollTo(window.scrollX, div.offsetTop + div.offsetHeight * fraction - 8);
  }

  function redessiner() {
    const n = pageCourante;
    const div = conteneur.children[n - 1];
    const fraction = div ? (window.scrollY - div.offsetTop) / div.offsetHeight : 0;
    for (const k of [...dessinees.keys()]) effacer(k);
    disposer();
    allerA(n, Math.max(0, fraction));
    // Agrandi, on reste centré sur la page (les deux côtés restent accessibles au doigt).
    window.scrollTo((document.documentElement.scrollWidth - window.innerWidth) / 2, window.scrollY);
    for (const d of conteneur.children) { observateur.unobserve(d); observateur.observe(d); }
  }

  let largeurPrecedente = 0;
  window.addEventListener('resize', () => {
    // Rotation ou multifenêtre : on recalcule la largeur des pages.
    if (doc && document.documentElement.clientWidth > 0 && document.documentElement.clientWidth !== largeurPrecedente) {
      largeurPrecedente = document.documentElement.clientWidth;
      redessiner();
    }
  });

  // pdf.js lit le PDF dans un worker et vérifie lui-même qu'il répond ; sinon (anciennes WebView,
  // iframe isolée) il travaille sur le fil principal, plus lentement mais sans bloquer.
  let lib = null;
  async function chargerPdfjs() {
    if (!lib) {
      lib = await import(blobJs(PDFJS));
      lib.GlobalWorkerOptions.workerSrc = blobJs(WORKER);
    }
    return lib;
  }

  async function ouvrir({ donnees, octets, page }) {
    try {
      const pdfjs = await chargerPdfjs();
      const data = octets ? new Uint8Array(octets) : Uint8Array.from(atob(donnees), (c) => c.charCodeAt(0));
      // isEvalSupported: false — aucun code généré à partir du PDF (protection contre les PDF piégés).
      doc = await pdfjs.getDocument({ data, isEvalSupported: false, enableXfa: false }).promise;
      formats = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const v = (await doc.getPage(n)).getViewport({ scale: 1 });
        formats.push(v.height / v.width);
      }
      conteneur.innerHTML = '';
      formats.forEach((f, i) => {
        const div = document.createElement('div');
        div.className = 'page';
        div.dataset.n = String(i + 1);
        div.style.aspectRatio = String(1 / f);
        conteneur.appendChild(div);
      });
      largeurPrecedente = document.documentElement.clientWidth;
      disposer();
      pageCourante = Math.min(Math.max(page || 1, 1), doc.numPages);
      allerA(pageCourante);
      for (const d of conteneur.children) observateur.observe(d);
      envoyer({ type: 'charge', pages: doc.numPages });
      envoyer({ type: 'page', page: pageCourante });
    } catch (e) {
      envoyer({ type: 'erreur', message: String((e && e.message) || e) });
    }
  }

  window.commandeLecteur = (c) => {
    if (c.type === 'ouvrir') ouvrir(c);
    else if (c.type === 'page' && doc) { pageCourante = c.page; allerA(c.page); envoyer({ type: 'page', page: c.page }); }
    else if (c.type === 'zoom' && c.zoom !== zoom) { zoom = c.zoom; if (doc) redessiner(); }
    else if (c.type === 'nuit') document.body.classList.toggle('nuit', !!c.nuit);
  };
  // Sur le web, seul l'écran parent peut piloter le lecteur.
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || window.parent === window) return;
    try { window.commandeLecteur(typeof e.data === 'string' ? JSON.parse(e.data) : e.data); } catch (_) {}
  });
  envoyer({ type: 'pret' });
})();
</script>
</body></html>`;
}
