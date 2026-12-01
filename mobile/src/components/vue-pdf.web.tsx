import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';

import { htmlLecteur, type CommandeLecteur, type MessageLecteur } from '@/lib/lecteur-pdf';

export type VuePdfHandle = { allerA: (page: number) => void };

type Props = {
  /** Sans objet sur le web : le PDF est lu en ligne. */
  fichier?: unknown;
  url?: string;
  pageInitiale: number;
  zoom: number;
  nuit: boolean;
  onMessage: (message: MessageLecteur) => void;
  ref?: Ref<VuePdfHandle>;
};

/** Version web : le lecteur tourne dans une iframe isolée (sandbox, scripts seulement). */
export function VuePdf({ url, pageInitiale, zoom, nuit, onMessage, ref }: Props) {
  const cadre = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [initial] = useState({ nuit, pageInitiale, zoom });
  const rappel = useRef(onMessage);
  useEffect(() => {
    rappel.current = onMessage;
  }, [onMessage]);

  // La page télécharge le PDF et le transmet à l'iframe, qui n'a aucun accès réseau.
  const [octets, setOctets] = useState<ArrayBuffer | null>(null);
  useEffect(() => {
    if (!url) return;
    let annule = false;
    Promise.all([
      htmlLecteur({ nuit: initial.nuit }),
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.arrayBuffer();
      }),
    ])
      .then(([page, pdf]) => {
        if (annule) return;
        setOctets(pdf);
        setHtml(page);
      })
      .catch((e) => !annule && rappel.current({ type: 'erreur', message: String(e) }));
    return () => {
      annule = true;
    };
  }, [url, initial.nuit]);

  const envoyer = (commande: CommandeLecteur) => cadre.current?.contentWindow?.postMessage(commande, '*');

  useEffect(() => {
    const recevoir = (e: MessageEvent) => {
      // Seuls les messages de notre iframe sont pris en compte.
      if (!cadre.current || e.source !== cadre.current.contentWindow || typeof e.data !== 'string') return;
      let message: MessageLecteur;
      try {
        message = JSON.parse(e.data);
      } catch {
        return;
      }
      if (message.type === 'pret' && octets) {
        // Copie : l'original reste disponible si l'iframe est rechargée.
        envoyer({ type: 'ouvrir', octets: octets.slice(0), page: initial.pageInitiale });
        envoyer({ type: 'zoom', zoom: initial.zoom });
      } else rappel.current(message);
    };
    window.addEventListener('message', recevoir);
    return () => window.removeEventListener('message', recevoir);
  }, [octets, initial]);

  useImperativeHandle(ref, () => ({ allerA: (page) => envoyer({ type: 'page', page }) }));
  useEffect(() => envoyer({ type: 'zoom', zoom }), [zoom]);
  useEffect(() => envoyer({ type: 'nuit', nuit }), [nuit]);

  if (!html) return null;
  return (
    <iframe
      ref={cadre}
      srcDoc={html}
      sandbox="allow-scripts"
      title="Livre"
      style={{ flex: 1, width: '100%', height: '100%', border: 0, background: 'transparent' }}
    />
  );
}
