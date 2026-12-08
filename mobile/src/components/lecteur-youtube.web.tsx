type Props = {
  playlist: string;
  video?: string;
  largeur: number;
  hauteur: number;
  onErreur: () => void;
};

/** Sur le web : lecteur YouTube intégré standard (le navigateur fournit le Referer). */
export function LecteurYoutube({ playlist, video, largeur, hauteur }: Props) {
  const source = video
    ? `https://www.youtube.com/embed/${encodeURIComponent(video)}?rel=0&iv_load_policy=3`
    : `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlist)}&rel=0&iv_load_policy=3`;
  return (
    <iframe
      title="Lecteur YouTube"
      src={source}
      width={largeur}
      height={hauteur}
      style={{ border: 0, display: 'block' }}
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
