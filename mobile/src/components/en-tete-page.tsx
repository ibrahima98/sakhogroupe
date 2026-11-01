import { Ionicons } from '@expo/vector-icons';
import type { NativeStackHeaderProps } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Rosace } from '@/components/illustrations';
import { Colors, Fonts, Spacing } from '@/constants/theme';

/**
 * En-tête des pages, comme dans les maquettes : flèche retour et titre en gras aligné
 * à gauche, sur le fond beige avec la rosace dorée.
 */
export function EnTetePage({ navigation, options, route, back }: NativeStackHeaderProps) {
  const { top } = useSafeAreaInsets();
  const titre = typeof options.title === 'string' ? options.title : route.name;
  const fond = (options.headerStyle && 'backgroundColor' in options.headerStyle && options.headerStyle.backgroundColor) || Colors.background;
  const couleur = (options.headerTintColor as string | undefined) ?? Colors.emerald;
  const nuit = fond !== Colors.background;

  return (
    <View style={[styles.enTete, { paddingTop: top + Spacing.two, backgroundColor: fond }]}>
      {!nuit && <Rosace />}
      {back && (
        <Pressable
          onPress={navigation.goBack}
          hitSlop={12}
          style={({ pressed }) => [styles.retour, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Retour">
          <Ionicons name="chevron-back" size={24} color={couleur} />
        </Pressable>
      )}
      <Text style={[styles.titre, { color: couleur }]} numberOfLines={1} accessibilityRole="header">
        {titre}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  enTete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    overflow: 'hidden',
  },
  retour: { marginLeft: -Spacing.one },
  titre: { flex: 1, fontFamily: Fonts.bold, fontSize: 20 },
});
