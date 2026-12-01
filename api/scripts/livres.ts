/**
 * Importe dans la base les livres déposés dans public/livres/<slug>.pdf (servis tels quels par
 * Vercel), avec leur couverture tirée de la 1re page. Idempotent : peut être relancé.
 * Les livres ajoutés plus tard par l'administrateur passent par la même table `livres`.
 * Outils requis : pdfinfo et pdftoppm (poppler), cwebp.
 * Usage : npm run livres
 */
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

import { sql } from '../lib/db.js';

const DOSSIER = path.resolve(import.meta.dirname, '../public/livres');
const AUTEUR = 'Mouhamed Mountakha Al-Tijani Sakho';

type Fiche = {
  slug: string;
  nom: string;
  titre_arabe?: string;
  auteur?: string;
  description: string;
  langues: ('ar' | 'fr' | 'en')[];
  rubrique: string;
  /** false : la 1re page n'est que du texte, l'app dessine une couverture aux couleurs de la charte. */
  couverture?: false;
};

// Dans l'ordre d'affichage.
const LIVRES: Fiche[] = [
  {
    slug: 'basic-arabic-01',
    nom: 'Basic Arabic 01 for Beginners',
    titre_arabe: 'محادثات عربية مبسطة للمبتدئين',
    description:
      'Manuel d’arabe pour débutants : dialogues du quotidien et vocabulaire islamique, avec translittération.',
    langues: ['ar', 'en'],
    rubrique: 'Langue arabe',
  },
  {
    slug: 'al-akhdari',
    nom: 'Al-Akhdari',
    titre_arabe: 'مختصر الأخضري',
    auteur: '‘Abd al-Raḥmān al-Akhḍarī · trad. Mouhamed Mountakha Sakho',
    description:
      'Le texte de fiqh de l’imam al-Akhḍarī (purification, prière), chaque section suivie de sa traduction anglaise.',
    langues: ['ar', 'en'],
    rubrique: 'Fiqh',
    couverture: false,
  },
  {
    slug: 'urjuza-miiyya',
    nom: 'Al-Urjuza al-Mi’iyya',
    titre_arabe: 'الأرجوزة المئية في ذكر حال أشرف البرية',
    description: 'Le poème de cent vers sur la vie du Prophète ﷺ : texte arabe, traduction anglaise et commentaire.',
    langues: ['ar', 'en'],
    rubrique: 'Sîra',
  },
  {
    slug: 'urjuza-100-questions',
    nom: '100 questions sur Al-Urjuza al-Mi’iyya',
    titre_arabe: 'مئة سؤال وجواب حول الأرجوزة المئية',
    description: 'Cent questions et réponses pour réviser la Sîra à partir du poème de cent vers.',
    langues: ['ar', 'en'],
    rubrique: 'Sîra',
  },
  {
    slug: 'nayl-al-maram',
    nom: 'Nayl al-Marām',
    titre_arabe: 'نيل المرام في حج خير الأنام',
    description: 'Le pèlerinage du Prophète ﷺ, en vers. Publié par Al-Madina University.',
    langues: ['ar'],
    rubrique: 'Hajj et Omra',
  },
  {
    slug: 'signes-omra-ar-en',
    nom: 'Les signes d’une Omra acceptée',
    titre_arabe: 'علامات قبول العمرة',
    description: 'Édition arabe et anglaise : reconnaître une Omra acceptée et en garder les fruits au retour.',
    langues: ['ar', 'en'],
    rubrique: 'Hajj et Omra',
  },
  {
    slug: 'huit-signes-omra',
    nom: 'Huit signes d’une Omra acceptée',
    description: 'Fiche en français : les huit signes, de la constance dans l’obéissance à la purification du cœur.',
    langues: ['fr'],
    rubrique: 'Hajj et Omra',
  },
  {
    slug: 'eight-signs-umrah',
    nom: 'Eight Signs of an Accepted Umrah',
    description: 'La même fiche, en anglais.',
    langues: ['en'],
    rubrique: 'Hajj et Omra',
  },
  {
    slug: 'forty-virtues-madinah',
    nom: 'Forty Virtues of Madinah',
    description:
      'Quarante mérites de Médine, de ses habitants, de ses lieux saints et de ses dattes, tirés du Coran et de la Sunna.',
    langues: ['en'],
    rubrique: 'Médine',
  },
  {
    slug: 'test-madinah',
    nom: 'Test : les mérites de Médine',
    titre_arabe: 'اختبار فضائل المدينة المنورة',
    description: 'Questionnaire bilingue sur « Forty Virtues of Madinah ». ICFA Institute.',
    langues: ['ar', 'en'],
    rubrique: 'Médine',
  },
  {
    slug: 'haa-al-tadani',
    nom: 'Hā’ al-Tadānī',
    titre_arabe: 'هاء التداني في مدح الغوث الصمداني',
    description: 'Poème à la louange d’Al Hadji Alioune Sakho, en arabe avec traductions française et anglaise.',
    langues: ['ar', 'fr', 'en'],
    rubrique: 'Poésie',
  },
  {
    slug: 'maratib-al-din',
    nom: 'Marātib al-Dīn',
    titre_arabe: 'مراتب الدين',
    description: 'Les degrés de la religion (islam, foi, excellence) d’après le hadith de Jibrîl, en vers.',
    langues: ['ar'],
    rubrique: 'Poésie',
  },
  {
    slug: 'tanbih-al-aghbiya',
    nom: 'Tanbīh al-Aghbiyā’',
    titre_arabe: 'تنبيه الأغبياء بأن أهل التصوف صفوة الأولياء',
    description: 'Poème : les gens du soufisme sont l’élite des saints.',
    langues: ['ar'],
    rubrique: 'Poésie',
  },
  {
    slug: 'talbiya-al-asi',
    nom: 'Talbiyat al-‘Āṣī',
    titre_arabe: 'تلبية العاصي ومناجاة الراجي',
    description: 'La talbiya du pécheur et l’intime prière de celui qui espère.',
    langues: ['ar'],
    rubrique: 'Poésie',
  },
  {
    slug: 'hasbuna-allah',
    nom: 'Ḥasbunā Allāh',
    titre_arabe: 'حسبنا الله ونعم الوكيل',
    description: 'Poème de confiance en Allah.',
    langues: ['ar'],
    rubrique: 'Poésie',
  },
  {
    slug: 'ila-allah-ashku',
    nom: 'Ilā Allāh ashkū',
    titre_arabe: 'إلى الله أشكو',
    description: 'Poème : c’est à Allah seul que l’on confie sa plainte et son besoin.',
    langues: ['ar'],
    rubrique: 'Poésie',
    couverture: false,
  },
  {
    slug: 'qulu-liman-la-yahtafi',
    nom: 'Qūlū li-man lā yaḥtafī',
    titre_arabe: 'قولوا لمن لا يحتفي بمحمد',
    description: 'Poème en l’honneur du Prophète ﷺ.',
    langues: ['ar'],
    rubrique: 'Poésie',
    couverture: false,
  },
  {
    slug: 'taqriz',
    nom: 'Taqrīẓ',
    titre_arabe: 'تقريظ للقطب الحاج عمر الفوتي التجاني',
    description: 'Texte d’éloge consacré à El Hadji Omar Foutiyou Tall.',
    langues: ['ar'],
    rubrique: 'Poésie',
    couverture: false,
  },
];

const executer = (cmd: string, args: string[]) =>
  execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();

for (const [ordre, { slug, rubrique, couverture, auteur = AUTEUR, ...fiche }] of LIVRES.entries()) {
  const pdf = path.join(DOSSIER, `${slug}.pdf`);
  if (!existsSync(pdf)) throw new Error(`${pdf} introuvable`);
  const pages = Number(/^Pages:\s+(\d+)/m.exec(executer('pdfinfo', [pdf]))?.[1]);
  if (!pages) throw new Error(`${slug} : PDF illisible`);

  let couvertureUrl: string | null = null;
  if (couverture !== false) {
    const image = path.join(DOSSIER, `${slug}.webp`);
    if (!existsSync(image)) {
      const png = path.join(DOSSIER, `${slug}-couverture`);
      executer('pdftoppm', [
        '-png',
        '-f',
        '1',
        '-l',
        '1',
        '-singlefile',
        '-scale-to-x',
        '360',
        '-scale-to-y',
        '-1',
        pdf,
        png,
      ]);
      executer('cwebp', ['-quiet', '-q', '80', `${png}.png`, '-o', image]);
      executer('rm', [`${png}.png`]);
    }
    couvertureUrl = `/livres/${slug}.webp`;
  }

  const [{ id: rubriqueId }] = await sql<{ id: string }[]>`
    insert into rubriques (nom) values (${rubrique})
    on conflict (nom) do update set nom = excluded.nom
    returning id
  `;
  // Adresses relatives : l'API les complète avec son origine (local ou Vercel).
  const ligne = {
    slug,
    nom: fiche.nom,
    titre_arabe: fiche.titre_arabe ?? null,
    auteur,
    description: fiche.description,
    langues: fiche.langues,
    rubrique_id: rubriqueId,
    pdf_url: `/livres/${slug}.pdf`,
    couverture_url: couvertureUrl,
    nb_pages: pages,
    taille: statSync(pdf).size,
    ordre,
    statut: 'publie',
  };
  await sql`
    insert into livres ${sql(ligne)}
    on conflict (slug) do update set ${sql(ligne)}, updated_at = now()
  `;
  console.log(`${slug} : ${pages} pages`);
}

console.log(`${LIVRES.length} livres importés.`);
await sql.end();
