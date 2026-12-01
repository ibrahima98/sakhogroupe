// Copie pdf.js (version « legacy », pour les WebView plus anciennes) dans les ressources de
// l'application : le lecteur de livres fonctionne ainsi hors ligne, sans CDN.
// L'extension .txt fait passer les fichiers pour des ressources (lues comme du texte), pas pour du code
// que Metro chercherait à assembler.
// Usage : node scripts/copier-pdfjs.mjs   (après une mise à jour de pdfjs-dist)

import { copyFileSync, readFileSync } from 'node:fs';
import path from 'node:path';

const MOBILE = path.resolve(import.meta.dirname, '..');
const SOURCE = path.join(MOBILE, 'node_modules/pdfjs-dist/legacy/build');
const { version } = JSON.parse(readFileSync(path.join(MOBILE, 'node_modules/pdfjs-dist/package.json'), 'utf8'));

for (const nom of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  copyFileSync(path.join(SOURCE, nom), path.join(MOBILE, 'assets/lecteur', `${nom}.txt`));
}
console.log(`pdf.js ${version} copié dans assets/lecteur.`);
