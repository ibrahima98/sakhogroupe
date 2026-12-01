import type { File } from 'expo-file-system';
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type Ref,
} from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { htmlLecteur, type CommandeLecteur, type MessageLecteur } from '@/lib/lecteur-pdf';

export type VuePdfHandle = { allerA: (page: number) => void };

type Props = {
  /** PDF téléchargé sur le téléphone. */
  fichier?: File;
  url?: string;
  pageInitiale: number;
  zoom: number;
  nuit: boolean;
  onMessage: (message: MessageLecteur) => void;
  ref?: Ref<VuePdfHandle>;
};

// Les types de react-native-webview 14 n'exposent pas sa référence : on la décrit ici.
type RefWebView = { injectJavaScript: (script: string) => void };
const WebViewRef = WebView as unknown as ComponentType<ComponentProps<typeof WebView> & { ref?: Ref<RefWebView> }>;

// Le lecteur n'a besoin d'aucune navigation : tout ce qui n'est pas sa propre page est refusé.
const ADRESSES_PERMISES = /^(about:blank|blob:|data:)/;

export function VuePdf({ fichier, pageInitiale, zoom, nuit, onMessage, ref }: Props) {
  const vue = useRef<RefWebView>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [nuitInitiale] = useState(nuit);

  useEffect(() => {
    htmlLecteur({ nuit: nuitInitiale })
      .then(setHtml)
      .catch((e) => onMessage({ type: 'erreur', message: String(e) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nuitInitiale]);

  const envoyer = (commande: CommandeLecteur) =>
    vue.current?.injectJavaScript(
      `window.commandeLecteur && window.commandeLecteur(${JSON.stringify(commande)}); true;`,
    );

  useImperativeHandle(ref, () => ({ allerA: (page) => envoyer({ type: 'page', page }) }));
  useEffect(() => envoyer({ type: 'zoom', zoom }), [zoom]);
  useEffect(() => envoyer({ type: 'nuit', nuit }), [nuit]);

  const recevoir = async (e: WebViewMessageEvent) => {
    let message: MessageLecteur;
    try {
      message = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (message.type === 'pret' && fichier) {
      try {
        envoyer({ type: 'ouvrir', donnees: await fichier.base64(), page: pageInitiale });
        envoyer({ type: 'zoom', zoom });
      } catch (erreur) {
        onMessage({ type: 'erreur', message: String(erreur) });
      }
      return;
    }
    onMessage(message);
  };

  if (!html) return null;
  return (
    <WebViewRef
      ref={vue}
      source={{ html }}
      originWhitelist={['about:*', 'blob:*', 'data:*']}
      onShouldStartLoadWithRequest={(r) => ADRESSES_PERMISES.test(r.url)}
      onMessage={recevoir}
      style={styles.vue}
      // MASVS-PLATFORM : pas d'accès aux fichiers, pas de fenêtres, pas de stockage persistant.
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      setSupportMultipleWindows={false}
      domStorageEnabled={false}
      cacheEnabled={false}
      javaScriptCanOpenWindowsAutomatically={false}
      mediaPlaybackRequiresUserAction
      textInteractionEnabled={false}
      setBuiltInZoomControls
      setDisplayZoomControls={false}
      overScrollMode="never"
    />
  );
}

const styles = StyleSheet.create({ vue: { flex: 1, backgroundColor: 'transparent' } });
