import { timingSafeEqual } from 'node:crypto';

import { erreur, json, securise } from '../../lib/http.js';
import { synchroniser } from '../../lib/sync.js';

/** Compare deux chaînes en temps constant (pas de fuite du secret par la durée de réponse). */
function egal(a: string, b: string): boolean {
  const ta = Buffer.from(a);
  const tb = Buffer.from(b);
  return ta.length === tb.length && timingSafeEqual(ta, tb);
}

/** GET /api/cron/sync : appelé par le cron Vercel (vercel.json) avec CRON_SECRET. */
export function GET(request: Request) {
  return securise(async () => {
    const secret = process.env.CRON_SECRET;
    // Sans secret configuré (ou trop court), la route reste fermée.
    if (!secret || secret.length < 32) return erreur(503, 'Synchronisation non configurée.');
    if (!egal(request.headers.get('authorization') ?? '', `Bearer ${secret}`)) {
      return erreur(401, 'Non autorisé');
    }
    return json(await synchroniser());
  });
}
