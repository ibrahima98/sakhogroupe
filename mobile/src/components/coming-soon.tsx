import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { pageLecture } from '@/lib/mise-en-page';

type Props = {
  title: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  /** Contenu affiché au-dessus (ex. choix Livres / Cours). */
  entete?: ReactElement;
};

/** Écran provisoire pour les pages pas encore développées. */
export function ComingSoon({ title, description, icon, entete }: Props) {
  return (
    // Défilant avec insets automatiques : rien ne passe sous l'en-tête iOS.
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={[styles.container, pageLecture]}>
      {entete}
      <View style={styles.panel}>
        <View style={styles.iconCircle}>
          <Ionicons name={icon} size={32} color={Colors.emerald} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <Text style={styles.badge}>En cours de développement</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.background },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.three,
    gap: Spacing.four,
  },
  panel: {
    backgroundColor: Colors.sand,
    borderRadius: Radius.lg,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: Fonts.semibold, fontSize: 20, color: Colors.text },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  badge: {
    marginTop: Spacing.two,
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.onYellow,
    backgroundColor: Colors.yellow,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
});
