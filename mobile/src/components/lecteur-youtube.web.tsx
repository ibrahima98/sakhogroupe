type Props = {
  playlist: string;
  largeur: number;
  hauteur: number;
  onErreur: () => void;
};

/** Sur le web : lecteur YouTube intégré standard (le navigateur fournit le Referer). */
export function LecteurYoutube({ playlist, largeur, hauteur }: Props) {
  return (
    <iframe
      title="Lecteur YouTube"
      src={`https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlist)}&rel=0&iv_load_policy=3`}
      width={largeur}
      height={hauteur}
      style={{ border: 0, display: 'block' }}
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
