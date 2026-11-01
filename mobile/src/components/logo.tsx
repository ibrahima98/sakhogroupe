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
  logo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tuile: {
    width: 56,
    height: 56,
    borderRadius: Radius.sm,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Au-dessus de 32 px de haut : taille minimale du symbole à l'écran (charte).
  symbole: { width: 38, height: 44 },
  nom: { fontFamily: Fonts.bold, fontSize: 20, letterSpacing: 2, color: Colors.emerald },
  sous: { fontFamily: Fonts.regular, fontSize: 10, letterSpacing: 3.5, color: Colors.textSecondary },
});
