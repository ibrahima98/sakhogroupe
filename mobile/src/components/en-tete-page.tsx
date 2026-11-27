import type { NativeStackHeaderProps } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icone } from '@/components/icone';
import { Rosace } from '@/components/illustrations';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useMiseEnPage } from '@/lib/mise-en-page';

/**
 * En-tête des pages, comme dans les maquettes : flèche retour et titre en gras aligné
 * à gauche, sur le fond beige avec la rosace dorée ; actions éventuelles à droite (headerRight).
 */
export function EnTetePage({ navigation, options, route, back }: NativeStackHeaderProps) {
  const { top, left, right } = useSafeAreaInsets();
  const { marge } = useMiseEnPage();
  const titre = typeof options.title === 'string' ? options.title : route.name;
  const fond =
    (options.headerStyle && 'backgroundColor' in options.headerStyle && options.headerStyle.backgroundColor) ||
    Colors.background;
  const couleur = (options.headerTintColor as string | undefined) ?? Colors.emerald;
  const nuit = fond !== Colors.background;

  return (
    <View
      style={[
        styles.enTete,
        {
          paddingTop: top + Spacing.two,
          paddingLeft: left + marge,
          paddingRight: right + marge,
          backgroundColor: fond,
        },
      ]}>
      {!nuit && <Rosace />}
      {back && (
        <Pressable
          onPress={navigation.goBack}
          hitSlop={12}
          style={({ pressed }) => [styles.retour, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Retour">
          <Icone nom="retour" taille={26} couleur={couleur} />
        </Pressable>
      )}
      <Text style={[styles.titre, { color: couleur }]} numberOfLines={1} accessibilityRole="header">
        {titre}
      </Text>
      {options.headerRight && (
        <View style={styles.actions}>{options.headerRight({ tintColor: couleur, canGoBack: !!back })}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  enTete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingBottom: Spacing.three,
    overflow: 'hidden',
  },
  retour: { marginLeft: -Spacing.one },
  titre: { flex: 1, fontFamily: Fonts.bold, fontSize: 24 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
