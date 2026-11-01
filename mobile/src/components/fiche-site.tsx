import * as WebBrowser from 'expo-web-browser';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icone, type NomIcone } from '@/components/icone';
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
  icon: NomIcone;
  label: string;
  principal?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.action, principal && styles.actionPrincipale, pressed && styles.presse]}
      accessibilityRole="button">
      <Icone nom={icon} taille={16} couleur={principal ? Colors.onYellow : Colors.emerald} />
      <Text style={[styles.actionTexte, principal && { color: Colors.onYellow }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Site sélectionné, comme la référence : nom et « Ouvrir le site » sur une rangée, puis
 * la description et les contacts lus sur la page d'accueil du site.
 */
export function FicheSiteCarte({ site, fiche }: Props) {
  const telephone = fiche?.telephone;
  const email = fiche?.email;
  return (
    <View style={styles.fiche}>
      <View style={styles.rangee}>
        <View style={styles.identite}>
          <Text style={styles.selection}>Site sélectionné</Text>
          <Text style={styles.nom} numberOfLines={1}>
            {site.nom}
          </Text>
        </View>
        <Pressable
          onPress={() => WebBrowser.openBrowserAsync(site.url)}
          style={({ pressed }) => [styles.ouvrir, pressed && styles.presse]}
          accessibilityRole="link">
          <Text style={styles.ouvrirTexte}>Ouvrir le site</Text>
        </Pressable>
      </View>
      <Text style={styles.description} numberOfLines={3}>
        {fiche?.description ?? site.description}
      </Text>
      {(telephone || email) && (
        <View style={styles.actions}>
          {telephone && (
            <Action
              icon="appeler"
              label={telephone}
              onPress={() => Linking.openURL(`tel:${telephone.replace(/[^\d+]/g, '')}`)}
            />
          )}
          {email && <Action icon="email" label="E-mail" onPress={() => Linking.openURL(`mailto:${email}`)} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fiche: { gap: Spacing.two },
  rangee: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  identite: { flex: 1 },
  selection: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.text },
  nom: { fontFamily: Fonts.bold, fontSize: 18, color: Colors.text },
  ouvrir: {
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three + 4,
    paddingVertical: Spacing.two + 4,
  },
  ouvrirTexte: { fontFamily: Fonts.bold, fontSize: 13, color: Colors.onYellow },
  description: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19, color: Colors.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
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
});
