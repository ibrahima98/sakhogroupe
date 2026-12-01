import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeuilleSable } from '@/components/feuille-sable';
import { Icone, estNomIcone, type NomIcone } from '@/components/icone';
import { Rosace } from '@/components/illustrations';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { PALIERS, useMiseEnPage } from '@/lib/mise-en-page';

type Item = {
  label: string;
  /** Icône de la charte, ou icône générique quand la charte n'en prévoit pas. */
  icon: NomIcone | ComponentProps<typeof Ionicons>['name'];
  href: Href;
};

// Les 7 tuiles du menu de la référence (05_Ecrans_PNG/08_plus.png).
const ITEMS: Item[] = [
  { label: 'Compteur de tasbih', icon: 'tasbih', href: '/tasbih' },
  { label: 'Livres et cours', icon: 'livres', href: '/livres' },
  { label: 'Voyages', icon: 'voyage', href: '/voyage' },
  { label: 'Préférences', icon: 'settings-outline', href: '/reglages' },
  { label: 'Confidentialité', icon: 'shield-checkmark-outline', href: '/reglages/confidentialite' },
  { label: 'À propos', icon: 'information-circle-outline', href: '/reglages/a-propos' },
  { label: 'Espace administrateur', icon: 'lock-closed-outline', href: '/reglages/admin' },
];

function Tuile({ item, largeur }: { item: Item; largeur: number }) {
  return (
    <Pressable
      onPress={() => router.push(item.href)}
      style={({ pressed }) => [styles.tuile, { width: largeur }, pressed && styles.presse]}
      accessibilityRole="button"
      accessibilityLabel={item.label}>
      {/* Charte : icône jaune dans la pastille vert foncé. */}
      <View style={styles.pastille}>
        {estNomIcone(item.icon) ? (
          <Icone nom={item.icon} taille={26} couleur={Colors.yellow} />
        ) : (
          <Ionicons name={item.icon} size={26} color={Colors.yellow} />
        )}
      </View>
      <Text style={styles.tuileTexte} numberOfLines={2}>
        {item.label}
      </Text>
    </Pressable>
  );
}

export default function PlusScreen() {
  const { largeur: ecran, marge } = useMiseEnPage();
  const { left, right } = useSafeAreaInsets();
  // 3 colonnes sur téléphone, 4 ou 5 sur tablette ; largeur exacte pour des tuiles égales.
  const colonnes = ecran >= PALIERS.large ? 5 : ecran >= PALIERS.moyen ? 4 : 3;
  const disponible = ecran - left - right - 2 * marge;
  const largeurTuile = Math.floor((disponible - ECART * (colonnes - 1)) / colonnes);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Rosace />
      <ScrollView contentContainerStyle={styles.contenu}>
        <View style={styles.haut}>
          <View style={styles.logo}>
            <Image
              source={require('@/assets/images/logo-complet.png')}
              style={styles.logoImage}
              contentFit="contain"
              accessibilityLabel="SAKHO GROUP SARL"
            />
          </View>
          <Text style={styles.titre}>Menu</Text>
          <Text style={styles.sousTitre}>Plus de fonctionnalités</Text>
        </View>

        <FeuilleSable style={[styles.feuille, { paddingHorizontal: marge }]}>
          <View style={styles.poignee} />
          <View style={styles.grille}>
            {ITEMS.map((item) => (
              <Tuile key={item.label} item={item} largeur={largeurTuile} />
            ))}
          </View>
        </FeuilleSable>
      </ScrollView>
    </SafeAreaView>
  );
}

const ECART = Spacing.two;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
  contenu: { flexGrow: 1 },
  haut: { alignItems: 'center', paddingTop: Spacing.four, paddingBottom: Spacing.five, gap: Spacing.one },
  logo: {
    width: 124,
    height: 140,
    borderRadius: 30,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.three,
  },
  // Logo complet (618 × 866) : proportions conservées, jamais déformé.
  logoImage: { width: 88, height: 123 },
  titre: { fontFamily: Fonts.bold, fontSize: 22, color: Colors.emerald },
  sousTitre: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.text },
  feuille: { paddingTop: Spacing.three, gap: Spacing.three },
  poignee: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: Colors.card, opacity: 0.8 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: ECART },
  tuile: {
    minHeight: 100,
    backgroundColor: Colors.card,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.one,
  },
  presse: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  pastille: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tuileTexte: { fontFamily: Fonts.bold, fontSize: 11.5, lineHeight: 15, color: Colors.emerald, textAlign: 'center' },
});
