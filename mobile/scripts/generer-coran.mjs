// Génère les données du Coran embarquées dans l'application (lecture hors ligne) :
//   src/data/coran.json             index : sourates, débuts des juz et des pages
//   src/data/sourates/NNN.json        texte arabe, traduction et minutage audio de chaque verset
//
// Sources : api.alquran.cloud (quran-uthmani, fr.hamidullah) pour le texte,
// api.quran.com (récitation 7, Mishary Rashid Alafasy) pour l'audio par sourate et son minutage.
// Usage : node scripts/generer-coran.mjs   (depuis le dossier mobile)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DOSSIER = path.resolve(import.meta.dirname, '../src/data');
const RECITATION = 7;
// Basmala telle qu'écrite dans le texte source : relevée sur Al-Fatiha 1 (signes diacritiques identiques).
let basmala = '';

async function lire(url, essais = 4) {
  for (let i = 1; ; i++) {
    try {
      const reponse = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
      return await reponse.json();
    } catch (erreur) {
      if (i >= essais) throw new Error(`${url} : ${erreur.message}`);
      await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
}

async function sourate(numero, attendu) {
  const [texte, audio] = await Promise.all([
    lire(`https://api.alquran.cloud/v1/surah/${numero}/editions/quran-uthmani,fr.hamidullah`),
    lire(`https://api.quran.com/api/v4/chapter_recitations/${RECITATION}/${numero}?segments=true`),
  ]);
  const [arabe, francais] = texte.data;
  const { audio_url, timestamps } = audio.audio_file;
  if (arabe.ayahs.length !== attendu || francais.ayahs.length !== attendu || timestamps.length !== attendu) {
    throw new Error(`Sourate ${numero} : nombre de versets incohérent`);
  }
  if (!audio_url.startsWith('https://')) throw new Error(`Sourate ${numero} : audio non https`);

  const versets = arabe.ayahs.map((ayah, i) => {
    let ar = ayah.text.trim();
    // La basmala d'ouverture est affichée à part (sauf Al-Fatiha, où elle est le verset 1).
    if (numero === 1 && i === 0) basmala = `${ar} `;
    else if (i === 0 && basmala && ar.startsWith(basmala)) ar = ar.slice(basmala.length);
    return [ar.trim(), francais.ayahs[i].text.trim(), timestamps[i].timestamp_from];
  });
  return { numero, audio: audio_url, duree: timestamps.at(-1).timestamp_to, versets };
}

const index = JSON.parse(await readFile(path.join(DOSSIER, 'coran.json'), 'utf8'));
await mkdir(path.join(DOSSIER, 'sourates'), { recursive: true });

const chargeurs = [];
for (const { numero, versets } of index.sourates) {
  const donnees = await sourate(numero, versets);
  const nom = String(numero).padStart(3, '0');
  await writeFile(path.join(DOSSIER, 'sourates', `${nom}.json`), JSON.stringify(donnees));
  chargeurs.push(`  ${numero}: () => require('./${nom}.json'),`);
  process.stdout.write(`${numero} `);
}

index.source = 'api.alquran.cloud (quran-uthmani, fr.hamidullah) ; api.quran.com (récitation Mishary Rashid Alafasy)';
await writeFile(path.join(DOSSIER, 'coran.json'), JSON.stringify(index));

// Chaque sourate n'est chargée qu'à son ouverture (require paresseux, lu par Metro).
await writeFile(
  path.join(DOSSIER, 'sourates', 'index.ts'),
  `// Fichier généré par scripts/generer-coran.mjs ; ne pas modifier à la main.\n\n` +
    `export const CHARGEURS: Record<number, () => unknown> = {\n${chargeurs.join('\n')}\n};\n`,
);
console.log('\nTerminé.');
