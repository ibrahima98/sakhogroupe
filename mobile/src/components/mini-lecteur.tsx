import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icone } from '@/components/icone';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { formatTemps, sourate } from '@/lib/coran';
import { arreter, lectureOuPause, useAudioCoran } from '@/lib/coran-audio';
import { pageLecture } from '@/lib/mise-en-page';

/**
 * Lecteur réduit de la maquette (03_coran) : visible sur toutes les pages tant qu'une
 * récitation est chargée ; le toucher rouvre la sourate à son verset en cours.
 */
export function MiniLecteur({ style }: { style?: object }) {
  const audio = useAudioCoran();
  if (!audio.sourate) return null;

  const { nom } = sourate(audio.sourate);
  const progression = audio.duree > 0 ? Math.min(1, audio.position / audio.duree) : 0;
  const detail = audio.erreur
    ? audio.erreur
    : `Verset ${audio.verset} · ${formatTemps(audio.position)} / ${formatTemps(audio.duree)}`;

  return (
    <View style={[styles.conteneur, pageLecture, style]}>
      <View style={styles.carte}>
        <Pressable
          style={styles.ouvrir}
          onPress={() => router.push({ pathname: '/sourate/[numero]', params: { numero: String(audio.sourate) } })}
          accessibilityRole="button"
          accessibilityLabel={`Ouvrir ${nom}, ${detail}`}>
          <Ionicons name="headset-outline" size={24} color={Colors.emerald} />
          <View style={styles.textes}>
            <Text style={styles.nom} numberOfLines={1}>
              {nom}
            </Text>
            <Text style={[styles.detail, audio.erreur && styles.erreur]} numberOfLines={1}>
              {detail}
            </Text>
          </View>
        </Pressable>
        <Pressable
          onPress={lectureOuPause}
          style={styles.bouton}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={audio.enLecture ? 'Pause' : 'Lecture'}>
          {audio.chargement && !audio.erreur ? (
            <ActivityIndicator color={Colors.yellow} />
          ) : (
            <Icone nom={audio.enLecture ? 'pause' : 'lecture'} taille={20} couleur={Colors.yellow} />
          )}
        </Pressable>
        <Pressable onPress={arreter} hitSlop={10} accessibilityRole="button" accessibilityLabel="Arrêter la récitation">
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </Pressable>
        <View style={styles.piste}>
          <View style={[styles.progression, { width: `${progression * 100}%` }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: Colors.sand,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.two + 2,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.three,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  ouvrir: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  textes: { flex: 1 },
  nom: { fontFamily: Fonts.bold, fontSize: 15, color: Colors.emerald },
  detail: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.text },
  erreur: { color: Colors.danger },
  bouton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  piste: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: Colors.border },
  progression: { height: 3, backgroundColor: Colors.yellow },
});
