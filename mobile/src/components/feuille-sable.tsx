import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

/** Feuille sable de la référence : fond #E9DEC3, coins hauts arrondis de 36 px, jusqu'en bas. */
export function FeuilleSable({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.feuille, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  feuille: {
    flexGrow: 1,
    backgroundColor: Colors.sand,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingTop: Spacing.four + Spacing.two,
    paddingBottom: Spacing.five,
    gap: Spacing.four,
  },
});
