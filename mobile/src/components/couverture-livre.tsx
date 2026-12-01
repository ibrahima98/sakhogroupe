import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import type { Livre } from '@/lib/livres';

/**
 * Couverture d'un livre : la 1re page du PDF, ou à défaut la couverture de la maquette 06a
 * (fond émeraude, cadre et titre arabe dorés).
 */
export function CouvertureLivre({ livre, largeur }: { livre: Livre; largeur: number }) {
  const hauteur = Math.round(largeur * 1.4);
  if (livre.couverture) {
    return (
      <Image
        source={{ uri: livre.couverture }}
        style={[styles.ombre, styles.image, { width: largeur, height: hauteur }]}
        contentFit="cover"
        contentPosition="top"
        transition={150}
        accessibilityIgnoresInvertColors
      />
    );
  }
  const arabe = !!livre.titre_arabe;
  return (
    <View style={[styles.ombre, styles.charte, { width: largeur, height: hauteur }]}>
      <View style={styles.cadre}>
        <Text
          style={arabe ? [styles.arabe, { fontSize: largeur / 5.2 }] : [styles.latin, { fontSize: largeur / 8 }]}
          numberOfLines={4}
          adjustsFontSizeToFit
          minimumFontScale={0.6}>
          {livre.titre_arabe ?? livre.titre}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ombre: {
    borderRadius: Radius.sm + 2,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  image: { backgroundColor: Colors.card, borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border },
  charte: { backgroundColor: Colors.emerald, padding: 8 },
  cadre: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.yellow,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  arabe: { fontFamily: Fonts.arabic, color: Colors.yellow, textAlign: 'center', writingDirection: 'rtl' },
  latin: { fontFamily: Fonts.semibold, color: Colors.yellow, textAlign: 'center' },
});
