import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ICONES: Record<string, [IconName, IconName]> = {
  index: ['home-outline', 'home'],
  coran: ['book-outline', 'book'],
  prieres: ['time-outline', 'time'],
  plus: ['ellipsis-horizontal', 'ellipsis-horizontal'],
};

/**
 * Barre du bas de la maquette : fond blanc, onglet actif en pilule verte avec son nom,
 * onglets inactifs réduits à leur icône grise.
 */
export function BarreDuBas({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.barre, { paddingBottom: Math.max(insets.bottom, Spacing.two) }]} role="tablist">
      {state.routes.map((route, index) => {
        const actif = index === state.index;
        const { options } = descriptors[route.key];
        const titre = options.title ?? route.name;
        const [icone, iconeActive] = ICONES[route.name] ?? ['ellipse-outline', 'ellipse'];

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
              <Ionicons name={actif ? iconeActive : icone} size={22} color={actif ? Colors.card : Colors.textSecondary} />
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
    backgroundColor: Colors.card,
    paddingTop: Spacing.two + 2,
    paddingHorizontal: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  onglet: { flex: 1, alignItems: 'center' },
  contenu: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2, height: 40, paddingHorizontal: Spacing.three },
  pilule: { backgroundColor: Colors.emerald, borderRadius: 20 },
  texte: { fontFamily: Fonts.semibold, fontSize: 13, color: Colors.card },
});
