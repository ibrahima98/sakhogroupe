/**
 * Serveur local qui imite les fonctions Vercel (api/*.ts → /api/*), sans compte Vercel.
 * Usage : DATABASE_URL=… npm run dev
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PORT) || 3001;
// Fichiers de public/ servis à la racine, comme sur Vercel (livres PDF et couvertures).
const PUBLIC = path.resolve(import.meta.dirname, '../public');
const TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.webp': 'image/webp',
  '.html': 'text/html; charset=utf-8',
};

async function fichierPublic(chemin: string) {
  const fichier = path.resolve(PUBLIC, `.${decodeURIComponent(chemin)}`);
  // Refuse toute sortie du dossier public (../) et les types non prévus.
  const type = TYPES[path.extname(fichier)];
  if (!fichier.startsWith(PUBLIC + path.sep) || !type) return null;
  try {
    return { type, contenu: await readFile(fichier) };
  } catch {
    return null;
  }
}

type Handler = (request: Request) => Promise<Response> | Response;
type Module = Partial<Record<'GET' | 'POST' | 'OPTIONS', Handler>>;

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  if (!url.pathname.startsWith('/api/')) {
    // Adresses sans extension (cleanUrls de Vercel) : /confidentialite → confidentialite.html.
    const chemin = path.extname(url.pathname) ? url.pathname : `${url.pathname}.html`;
    const fichier = req.method === 'GET' ? await fichierPublic(chemin) : null;
    if (!fichier) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': fichier.type,
      'Content-Length': fichier.contenu.length,
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(fichier.contenu);
    return;
  }
  try {
    const mod: Module = await import(`../api${url.pathname.replace(/^\/api/, '')}.ts`);
    const handler = mod[req.method as keyof Module];
    if (!handler) {
      res.writeHead(405).end();
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const request = new Request(url, {
      method: req.method,
      headers: req.headers as Record<string, string>,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    const response = await handler(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    const introuvable = (e as { code?: string }).code === 'ERR_MODULE_NOT_FOUND';
    res.writeHead(introuvable ? 404 : 500, { 'Content-Type': 'text/plain' });
    res.end(introuvable ? 'Not found' : String(e));
  }
}).listen(PORT, () => console.log(`API locale : http://localhost:${PORT}/api/publications`));
