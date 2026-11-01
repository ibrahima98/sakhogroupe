import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

/**
 * Logo de l'en-tête, comme dans la maquette : symbole officiel (coupole et livre)
 * dans une tuile blanche, avec « SAKHO » et « GROUP SARL ». Le symbole n'est jamais
 * déformé ni recoloré (charte, usages interdits).
 */
export function Logo() {
  return (
    <View style={styles.logo} accessibilityRole="image" accessibilityLabel="SAKHO GROUP SARL">
      <View style={styles.tuile}>
        <Image source={require('@/assets/images/logo-symbole.png')} style={styles.symbole} contentFit="contain" />
      </View>
      <View>
        <Text style={styles.nom}>SAKHO</Text>
        <Text style={styles.sous}>GROUP SARL</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2 },
  tuile: {
    width: 46,
    height: 46,
    borderRadius: Radius.sm,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Symbole de 32 px de haut : taille minimale à l'écran fixée par la charte.
  symbole: { width: 30, height: 34 },
  nom: { fontFamily: Fonts.bold, fontSize: 18, letterSpacing: 1, color: Colors.emerald },
  sous: { fontFamily: Fonts.regular, fontSize: 9.5, letterSpacing: 2.4, color: Colors.textSecondary, marginTop: -3 },
});
