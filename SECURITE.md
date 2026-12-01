# Sécurité — SAKHO GROUP

Référentiels suivis : **OWASP MASVS** (application mobile) et **OWASP API Security Top 10** (API Vercel).

## API (`api/`)

| Risque | Mesure |
| --- | --- |
| Injection (API8) | Requêtes SQL paramétrées (postgres.js, gabarits balisés) ; aucune concaténation. |
| Paramètres non validés | Liste blanche stricte : `site` parmi les 5 sites connus, `rubrique` et `type` parmi les valeurs prévues, `limite` entière bornée à 1–50 ; sinon **400**. |
| Fuite d'informations | Toute exception devient un **500 générique** ; le détail reste dans les journaux Vercel. |
| Authentification de la synchro (API2) | `GET /api/cron/sync` exige `Authorization: Bearer CRON_SECRET` (≥ 32 caractères), comparé **en temps constant** ; sans secret valide, la route est fermée (503). |
| En-têtes | `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, HSTS. |
| CORS | Lecture publique en `GET` uniquement, sans cookies ni données personnelles. |
| Pagination (API4) | Listes complètes servies par pages : `page` bornée (1–10 000), `par_page` bornée à 50, recherche de livres limitée à 60 caractères (caractères `%` et `_` cherchés tels quels). |
| Fichiers publics | `public/livres` servi tel quel (PDF, couvertures) ; en local, `scripts/dev.ts` refuse toute sortie du dossier (`../`) et tout type autre que PDF et WebP. |
| Contenus tiers (API10) | Les sites sources sont des **constantes** (pas de SSRF) ; les liens récupérés ne sont gardés qu'en **https** (http converti, `javascript:`, `data:`… rejetés) ; e-mails et téléphones au format strict. |
| Consommation de ressources (API4) | Réponses en cache CDN (`s-maxage=60`), pages limitées à 50, page HTML lue au plus 1,5 Mo, délai de 15 s par site. |
| Dépendances | `npm audit --omit=dev` : 0 vulnérabilité (le paquet `@vercel/functions`, vulnérable via `zod`, a été retiré). |
| Secrets | Uniquement dans les variables d'environnement Vercel et des fichiers `.env*` ignorés par git. |

## Application mobile (`mobile/`)

| MASVS | Mesure |
| --- | --- |
| STORAGE | Aucun secret sur le téléphone : seulement préférences, tasbih et cache de contenus publics (AsyncStorage). Les futurs jetons de l'espace admin iront dans **expo-secure-store** (Keychain / Keystore). |
| NETWORK | En production, l'API n'est appelée qu'en **https** (refus sinon) ; Android bloque le trafic en clair dans les versions publiées. |
| PLATFORM | Tout lien externe passe par `src/lib/liens.ts` : https uniquement, navigateur intégré ; `tel:` et `mailto:` validés. Liens profonds (`sakhogroup://`) : paramètres en liste blanche (`filtre`, `onglet`). |
| PRIVACY | Localisation utilisée sur le téléphone seulement (calcul des prières), jamais envoyée ; pas de compte, pas de suivi. |
| STORAGE (Coran) | Audio téléchargé dans le dossier privé de l'app (`Paths.document/coran-audio`), écrit d'abord en `.part` puis renommé : jamais de fichier partiel pris pour valide. Noms de fichiers dérivés d'un numéro 1–114 seulement. |
| NETWORK (Coran) | Texte et traduction embarqués (aucun appel réseau pour lire). Audio : adresses https fixes issues des données embarquées, refusées si non https. |
| PLATFORM (Coran) | Lien profond `sakhogroup://sourate/<n>?verset=<v>` : numéro validé (entier 1–114, sinon page « introuvable »), verset borné au nombre de versets. |
| PRIVACY (Coran) | Lecture audio uniquement : permissions micro retirées (`microphonePermission: false`, `recordAudioAndroid: false` dans `app.json`). Favoris, marque-pages et reprise restent sur le téléphone. |
| STORAGE (Livres) | PDF téléchargés dans le dossier privé de l'app (`Paths.document/livres`), en `.part` puis renommés ; refusés s'ils ne commencent pas par `%PDF`. Nom de fichier tiré de l'identifiant nettoyé (lettres, chiffres, tirets). Version enregistrée : un PDF remplacé par l'admin est retéléchargé. |
| NETWORK (Livres) | PDF uniquement en **https** en production. Le lecteur lui-même n'a **aucun accès réseau** (CSP `connect-src blob: data:`) : le PDF lui est transmis par l'app. |
| PLATFORM (Livres) | PDF affiché par **pdf.js 6.5** (embarqué, pas de CDN ; version postérieure à la faille CVE-2024-4367) avec `isEvalSupported: false` et sans XFA. WebView : navigation bloquée hors de sa propre page, pas d'accès aux fichiers, pas de fenêtres, pas de stockage. Web : iframe `sandbox="allow-scripts"`, messages vérifiés par leur source. Identifiant de route validé (uuid). |
| CODE | Typage strict TypeScript, lint ESLint, format Prettier commun ; `npm audit` sans faille haute ni critique. |

## À faire

- **Changer le mot de passe de la base Neon** (il a circulé hors de Vercel), puis mettre à jour `api/.env.neon` et redéployer.
- Espace admin : connexion avec mots de passe hachés (argon2/bcrypt), limitation des tentatives, jetons courts en expo-secure-store.
- Formulaire Voyage : limitation de débit par IP et protection anti-robot avant d'accepter des `POST`.
- Utiliser un rôle Postgres en lecture seule pour les routes publiques.
