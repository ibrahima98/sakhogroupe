import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { dateRelative, nomSite, type Publication } from '@/lib/publications';

type Props = {
  publication: Publication;
  onPress: (publication: Publication) => void;
  /** Ex. largeur fixe dans un carrousel. */
  style?: StyleProp<ViewStyle>;
};

/** Carte unique pour image et vidéo : affiche 16:9, badge, titre sur 2 lignes, site, date. */
export function PublicationCard({ publication, onPress, style }: Props) {
  const estVideo = publication.type === 'video';
  return (
    <Pressable
      onPress={() => onPress(publication)}
      style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${estVideo ? 'Vidéo' : 'Photo'} : ${publication.titre}`}>
      <View style={styles.afficheBox}>
        {publication.affiche ? (
          <Image source={publication.affiche} style={styles.affiche} contentFit="cover" transition={200} />
        ) : (
          <View style={[styles.affiche, styles.sansAffiche]}>
            <Ionicons name={estVideo ? 'videocam-outline' : 'image-outline'} size={36} color={Colors.textSecondary} />
          </View>
        )}
        {estVideo && (
          <View style={styles.play}>
            <Ionicons name="play" size={22} color={Colors.card} />
          </View>
        )}
        {/* Référence : type en pastille en haut à gauche, durée en bas à droite. */}
        {estVideo ? (
          !!publication.duree && <Text style={styles.duree}>{publication.duree}</Text>
        ) : (
          <View style={styles.type}>
            <Ionicons
              name={publication.rubrique === 'cours' ? 'school-outline' : 'image-outline'}
              size={13}
              color={Colors.card}
            />
            <Text style={styles.typeTexte}>{publication.rubrique === 'cours' ? 'Cours' : 'Photo'}</Text>
          </View>
        )}
      </View>
      <View style={styles.texte}>
        <Text style={styles.titre} numberOfLines={2}>
          {publication.titre}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.metaTexte} numberOfLines={1}>
            {nomSite(publication.site)}
          </Text>
          {/* Les cours Moodle n'ont pas de date de publication : on ne l'affiche pas. */}
          {publication.rubrique !== 'cours' && <Text style={styles.metaTexte}>{dateRelative(publication.date)}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

/** Carte grisée affichée pendant le chargement. */
export function PublicationCardSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]}>
      <View style={[styles.affiche, { backgroundColor: Colors.skeleton }]} />
      <View style={styles.texte}>
        <View style={[styles.ligne, { width: '90%' }]} />
        <View style={[styles.ligne, { width: '40%' }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.card, borderRadius: 22, overflow: 'hidden' },
  pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  afficheBox: { position: 'relative' },
  affiche: { width: '100%', aspectRatio: 16 / 9, backgroundColor: Colors.sand },
  sansAffiche: { alignItems: 'center', justifyContent: 'center' },
  play: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 46,
    height: 46,
    marginTop: -23,
    marginLeft: -23,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  duree: {
    position: 'absolute',
    right: Spacing.three,
    bottom: Spacing.three,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    color: Colors.card,
    fontFamily: Fonts.medium,
    fontSize: 12,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  type: {
    position: 'absolute',
    left: Spacing.two,
    top: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: 'rgba(13, 58, 45, 0.85)',
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  typeTexte: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.card },
  texte: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
  },
  titre: { fontFamily: Fonts.bold, fontSize: 15, lineHeight: 21, color: Colors.text },
  meta: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  metaTexte: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, flexShrink: 1 },
  ligne: { height: 12, borderRadius: 6, backgroundColor: Colors.skeleton, marginVertical: 3 },
});
