import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import { Colors } from '@/constants/theme';
import { ORIGINE_APP } from '@/lib/videos';

type Props = {
  playlist: string;
  /** Vidéo précise à lire (sinon : la playlist de la chaîne). */
  video?: string;
  largeur: number;
  hauteur: number;
  onErreur: () => void;
};

/**
 * Lecteur YouTube officiel (IFrame API) dans une WebView. Page du lecteur générée localement
 * (pas de page tierce) et servie sous l'origine de l'app, transmise à YouTube comme Referer.
 * Rien n'est affiché par-dessus le lecteur (règles YouTube).
 */
export function LecteurYoutube({ playlist, video, largeur, hauteur, onErreur }: Props) {
  const [pret, setPret] = useState(false);
  return (
    <View style={{ width: largeur, height: hauteur }}>
      {!pret && (
        <View style={styles.attente}>
          <ActivityIndicator color={Colors.sand} />
        </View>
      )}
      <YoutubePlayer
        key={video ?? playlist}
        width={largeur}
        height={hauteur}
        {...(video ? { videoId: video } : { playList: playlist })}
        play={false}
        useLocalHTML
        baseUrlOverride={ORIGINE_APP}
        initialPlayerParams={{ rel: false, iv_load_policy: 3 }}
        onReady={() => setPret(true)}
        onError={onErreur}
        webViewStyle={{ opacity: pret ? 1 : 0 }}
        webViewProps={{
          // MASVS-PLATFORM : la WebView ne sert qu'au lecteur.
          allowFileAccess: false,
          setSupportMultipleWindows: false,
          javaScriptCanOpenWindowsAutomatically: false,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  attente: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
