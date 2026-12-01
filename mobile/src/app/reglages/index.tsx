import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icone, type NomIcone } from '@/components/icone';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { METHODES } from '@/lib/prayer';
import { usePreferences } from '@/lib/preferences';
import { pageLecture } from '@/lib/mise-en-page';

type Ligne = { label: string; detail?: string; icon?: NomIcone; href: Href };

/** Préférences : langue, méthode de calcul des prières et rappels. */
export default function PreferencesScreen() {
  const { methodePriere, rappels } = usePreferences();
  const actifs = Object.values(rappels).filter(Boolean).length;
  const lignes: Ligne[] = [
    { label: 'Langue', detail: 'Français', href: '/reglages/langue' },
    {
      label: 'Méthode de prière',
      detail: METHODES.find((m) => m.id === methodePriere)?.nom,
      icon: 'heures_priere',
      href: '/reglages/methode-priere',
    },
    {
      label: 'Notifications',
      detail: `${actifs} rappel${actifs > 1 ? 's' : ''} sur 5`,
      icon: 'notifications',
      href: '/reglages/notifications',
    },
  ];

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.contenu, pageLecture]}>
      <View style={styles.carte}>
        {lignes.map((l) => (
          <Pressable
            key={l.label}
            onPress={() => router.push(l.href)}
            style={({ pressed }) => [styles.ligne, pressed && { backgroundColor: Colors.background }]}
            accessibilityRole="button">
            {l.icon ? (
              <Icone nom={l.icon} taille={22} />
            ) : (
              <Ionicons name="language-outline" size={22} color={Colors.emerald} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{l.label}</Text>
              {l.detail && <Text style={styles.detail}>{l.detail}</Text>}
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: Spacing.three },
  carte: { backgroundColor: Colors.card, borderRadius: Radius.md, overflow: 'hidden' },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  label: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.text },
  detail: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
});
