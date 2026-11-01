import { Ionicons } from '@expo/vector-icons';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { Icone } from '@/components/icone';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { hadithDuJour } from '@/lib/hadiths';

/** Carte mise en avant sur l'accueil : le hadith du jour, à lire et à partager. */
export function HadithDuJour() {
  const hadith = hadithDuJour();

  const partager = () =>
    Share.share({ message: `${hadith.arabe}\n\n« ${hadith.francais} »\n— ${hadith.source}\n\nSAKHO GROUP` }).catch(() => {});

  return (
    <View style={styles.carte}>
      <View style={styles.haut}>
        <View style={styles.etiquette}>
          <Ionicons name="sparkles" size={12} color={Colors.onYellow} />
          <Text style={styles.etiquetteTexte}>Hadith du jour</Text>
        </View>
        <Pressable onPress={partager} hitSlop={10} accessibilityRole="button" accessibilityLabel="Partager le hadith">
          <Icone nom="partager" taille={20} couleur={Colors.yellow} />
        </Pressable>
      </View>
      <Text style={styles.arabe}>{hadith.arabe}</Text>
      <Text style={styles.francais}>« {hadith.francais} »</Text>
      <Text style={styles.source}>{hadith.source}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    backgroundColor: Colors.emerald,
    borderRadius: Radius.lg,
    padding: Spacing.three + 4,
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: Colors.emeraldDeep,
  },
  haut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  etiquette: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 3,
  },
  etiquetteTexte: { fontFamily: Fonts.bold, fontSize: 11, color: Colors.onYellow },
  arabe: {
    fontFamily: Fonts.arabic,
    fontSize: 24,
    lineHeight: 44,
    color: Colors.card,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  francais: { fontFamily: Fonts.medium, fontSize: 15, lineHeight: 22, color: Colors.sand },
  source: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.yellow },
});
