import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import type { ComponentProps } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import type { FicheSite, SiteInfo } from '@/lib/sites';

type Props = {
  site: SiteInfo;
  /** Fiche lue sur le site ; absente tant qu'elle n'est pas chargée. */
  fiche?: FicheSite;
};

function Action({
  icon,
  label,
  principal,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  principal?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.action, principal && styles.actionPrincipale, pressed && styles.presse]}
      accessibilityRole="button">
      <Ionicons name={icon} size={16} color={principal ? Colors.onYellow : Colors.emerald} />
      <Text style={[styles.actionTexte, principal && { color: Colors.onYellow }]}>{label}</Text>
    </Pressable>
  );
}

/** Présentation d'un site : image, titre, description et contacts lus sur sa page d'accueil. */
export function FicheSiteCarte({ site, fiche }: Props) {
  const telephone = fiche?.telephone;
  const email = fiche?.email;
  return (
    <View style={styles.carte}>
      <View style={styles.visuel}>
        {fiche?.image ? (
          <Image source={fiche.image} style={StyleSheet.absoluteFill} contentFit="contain" transition={200} />
        ) : (
          <Ionicons name={site.icon} size={40} color={Colors.emerald} />
        )}
      </View>
      <View style={styles.corps}>
        <Text style={styles.nom}>{fiche?.titre ?? site.nom}</Text>
        <Text style={styles.domaine}>{site.nom}</Text>
        <Text style={styles.description} numberOfLines={4}>
          {fiche?.description ?? site.description}
        </Text>
        <View style={styles.actions}>
          <Action icon="open-outline" label="Ouvrir le site" principal onPress={() => WebBrowser.openBrowserAsync(site.url)} />
          {telephone && (
            <Action
              icon="call-outline"
              label="Appeler"
              onPress={() => Linking.openURL(`tel:${telephone.replace(/[^\d+]/g, '')}`)}
            />
          )}
          {email && <Action icon="mail-outline" label="E-mail" onPress={() => Linking.openURL(`mailto:${email}`)} />}
        </View>
        {(telephone || email) && (
          <Text style={styles.contacts}>{[telephone, email].filter(Boolean).join(' · ')}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { backgroundColor: Colors.card, borderRadius: Radius.lg, overflow: 'hidden' },
  visuel: {
    height: 140,
    backgroundColor: Colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corps: { padding: Spacing.three, gap: Spacing.one },
  nom: { fontFamily: Fonts.semibold, fontSize: 18, color: Colors.text },
  domaine: { fontFamily: Fonts.semibold, fontSize: 11, color: Colors.gold },
  description: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    backgroundColor: Colors.sand,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  actionPrincipale: { backgroundColor: Colors.yellow },
  presse: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  actionTexte: { fontFamily: Fonts.semibold, fontSize: 13, color: Colors.emerald },
  contacts: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: Spacing.one },
});
