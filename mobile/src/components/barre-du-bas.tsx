import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icone, type NomIcone } from '@/components/icone';
import { Colors, Fonts, Spacing } from '@/constants/theme';

const ICONES: Record<string, NomIcone> = {
  index: 'accueil',
  coran: 'coran',
  prieres: 'heures_priere',
  plus: 'plus',
};

/**
 * Barre du bas de la maquette : fond blanc, onglet actif en pilule verte avec son nom
 * (icône jaune, comme le veut la charte), onglets inactifs réduits à leur icône grise.
 */
export function BarreDuBas({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View
      style={[
        styles.barre,
        {
          paddingBottom: Math.max(insets.bottom, Spacing.two),
          paddingLeft: insets.left + Spacing.two,
          paddingRight: insets.right + Spacing.two,
        },
      ]}
      role="tablist">
      {state.routes.map((route, index) => {
        const actif = index === state.index;
        const { options } = descriptors[route.key];
        const titre = options.title ?? route.name;
        const icone = ICONES[route.name] ?? 'plus';

        const appuyer = () => {
          const evenement = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!actif && !evenement.defaultPrevented) {
            if (Platform.OS !== 'web') Haptics.selectionAsync();
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={appuyer}
            style={styles.onglet}
            role="tab"
            accessibilityState={{ selected: actif }}
            accessibilityLabel={titre}>
            <View style={[styles.contenu, actif && styles.pilule]}>
              <Icone nom={icone} taille={24} couleur={actif ? Colors.yellow : Colors.textSecondary} />
              {actif && <Text style={styles.texte}>{titre}</Text>}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barre: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.card,
    paddingTop: Spacing.two + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  onglet: { alignItems: 'center' },
  contenu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 42,
    paddingHorizontal: Spacing.three + 2,
  },
  pilule: { backgroundColor: Colors.emerald, borderRadius: 21 },
  // Référence : nom de l'onglet actif en jaune et en gras, comme son icône.
  texte: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.yellow },
});
