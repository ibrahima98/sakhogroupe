import { useState } from 'react';

import { ImageViewer } from '@/components/image-viewer';
import type { Publication } from '@/lib/publications';
import { ouvrirLien } from '@/lib/liens';

/**
 * Ouvre une publication : une vidéo dans le lecteur du site, une photo en grand,
 * le reste sur le site. `visionneuse` est à placer une fois dans l'écran.
 */
export function useOuvrirPublication() {
  const [photo, setPhoto] = useState<Publication | null>(null);

  const ouvrir = (p: Publication) => {
    if (p.type === 'video') ouvrirLien(p.media_url ?? p.url);
    else if (p.affiche && p.rubrique !== 'cours') setPhoto(p);
    else ouvrirLien(p.url);
  };

  const visionneuse = (
    <ImageViewer publication={photo} onClose={() => setPhoto(null)} onOpenSite={(p) => ouvrirLien(p.url)} />
  );

  return { ouvrir, visionneuse };
}
