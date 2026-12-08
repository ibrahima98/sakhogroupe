import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icone, type NomIcone } from '@/components/icone';
import { Colors, Fonts, LargeurMax, Radius, Spacing } from '@/constants/theme';
import { useMiseEnPage } from '@/lib/mise-en-page';

type Fonctionnalite = {
  label: string;
  icon: NomIcone;
  href: Href;
  couleur: string; // icône
  fond: string; // tuile
};

// Référence : pastilles vert foncé à icône jaune (charte : jaune dans les pastilles vertes).
const VERT = { couleur: Colors.yellow, fond: Colors.emerald };

// Toutes les fonctionnalités, par ordre d'importance : l'accueil affiche les premières
// (3 sur téléphone, davantage sur tablette), les autres sont dans « Plus ».
const FONCTIONNALITES: Fonctionnalite[] = [
  { label: 'Coran', icon: 'coran', href: '/coran', ...VERT },
  { label: 'Tasbih', icon: 'tasbih', href: '/tasbih', ...VERT },
  { label: 'Voyage', icon: 'voyage', href: '/voyage', ...VERT },
  { label: 'Sites', icon: 'sites', href: '/sites', ...VERT },
  { label: 'Prières', icon: 'heures_priere', href: '/prieres', ...VERT },
  { label: 'Livres', icon: 'livres', href: '/livres', ...VERT },
  { label: 'Vidéos', icon: 'video', href: '/videos', ...VERT },
  { label: 'Cours', icon: 'video', href: '/livres?onglet=cours', ...VERT },
  { label: 'Rappels', icon: 'notifications', href: '/reglages/notifications', ...VERT },
];

const LARGEUR_TUILE = 84;

function Tuile({
  label,
  icon,
  couleur,
  fond,
  onPress,
}: Pick<Fonctionnalite, 'label' | 'icon' | 'couleur' | 'fond'> & { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tuile, pressed && styles.presse]}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <View style={[styles.carre, { backgroundColor: fond }]}>
        <Icone nom={icon} taille={28} couleur={couleur} />
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Raccourcis à la manière de Wave : quelques tuiles + « Plus » qui ouvre toutes les fonctionnalités. */
export function Raccourcis() {
  const [ouvert, setOuvert] = useState(false);
  const { largeur, marge } = useMiseEnPage();
  // Autant de tuiles que la largeur le permet (3 sur téléphone), « Plus » compris.
  const parRangee = Math.max(4, Math.floor((largeur - 2 * marge) / (LARGEUR_TUILE + Spacing.three)));
  // Si tout tient sur la rangée, on affiche tout ; sinon on garde une place pour « Plus ».
  const visibles = FONCTIONNALITES.length <= parRangee ? FONCTIONNALITES : FONCTIONNALITES.slice(0, parRangee - 1);

  const aller = (href: Href) => {
    setOuvert(false);
    router.push(href);
  };

  return (
    <>
      <View style={[styles.rangee, parRangee > 4 && styles.rangeeLarge]}>
        {visibles.map((f) => (
          <Tuile key={f.label} {...f} onPress={() => aller(f.href)} />
        ))}
        {/* « Plus » n'a de sens que s'il reste des fonctionnalités cachées. */}
        {visibles.length < FONCTIONNALITES.length && (
          <Tuile
            label="Plus"
            icon="plus"
            couleur={Colors.emerald}
            fond={Colors.yellow}
            onPress={() => setOuvert(true)}
          />
        )}
      </View>

      <Modal visible={ouvert} transparent animationType="slide" onRequestClose={() => setOuvert(false)}>
        <Pressable style={styles.voile} onPress={() => setOuvert(false)} accessibilityLabel="Fermer" />
        <SafeAreaView edges={['bottom']} style={styles.feuille}>
          <View style={styles.poignee} />
          <Text style={styles.titre}>Toutes les fonctionnalités</Text>
          <View style={styles.grille}>
            {FONCTIONNALITES.map((f) => (
              <View key={f.label} style={styles.case}>
                <Tuile {...f} onPress={() => aller(f.href)} />
              </View>
            ))}
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  rangee: { flexDirection: 'row', justifyContent: 'space-between' },
  rangeeLarge: { justifyContent: 'flex-start', gap: Spacing.three },
  tuile: { width: LARGEUR_TUILE, alignItems: 'center', gap: Spacing.one + 2 },
  presse: { opacity: 0.8, transform: [{ scale: 0.96 }] },
  carre: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: Fonts.bold, fontSize: 12, color: Colors.emerald },

  voile: { flex: 1, backgroundColor: 'rgba(13, 58, 45, 0.35)' },
  feuille: {
    width: '100%',
    maxWidth: LargeurMax,
    alignSelf: 'center',
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
  },
  poignee: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginVertical: Spacing.two + 2,
  },
  titre: { fontFamily: Fonts.semibold, fontSize: 16, color: Colors.text, marginBottom: Spacing.three },
  // Grille de 4 colonnes dans la feuille (centrée et limitée en largeur sur tablette).
  grille: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.four },
  case: { width: '25%', alignItems: 'center' },
});
