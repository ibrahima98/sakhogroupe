import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icone, type NomIcone } from '@/components/icone';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

type Fonctionnalite = {
  label: string;
  icon: NomIcone;
  href: Href;
  couleur: string; // icône
  fond: string; // tuile
};

// Règle de la charte : jaune dans les pastilles vertes, vert foncé sur le jaune et sur le sable.
const VERT = { couleur: Colors.yellow, fond: Colors.emerald };
const JAUNE = { couleur: Colors.emerald, fond: Colors.yellow };
const SABLE = { couleur: Colors.emerald, fond: Colors.sand };

// Toutes les fonctionnalités ; les 3 premières sont affichées sur l'accueil.
const FONCTIONNALITES: Fonctionnalite[] = [
  { label: 'Sites', icon: 'sites', href: '/sites', ...VERT },
  { label: 'Tasbih', icon: 'tasbih', href: '/tasbih', ...JAUNE },
  { label: 'Voyage', icon: 'voyage', href: '/voyage', ...SABLE },
  { label: 'Coran', icon: 'coran', href: '/coran', ...VERT },
  { label: 'Prières', icon: 'heures_priere', href: '/prieres', ...JAUNE },
  { label: 'Livres', icon: 'livres', href: '/livres', ...SABLE },
  { label: 'Cours', icon: 'video', href: '/livres?onglet=cours', ...VERT },
  { label: 'Rappels', icon: 'notifications', href: '/reglages/notifications', ...JAUNE },
];

const NB_VISIBLES = 3;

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
      style={({ pressed }) => [styles.tuile, pressed && { opacity: 0.7 }]}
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

/** Raccourcis à la manière de Wave : 3 tuiles + « Plus » qui ouvre toutes les fonctionnalités. */
export function Raccourcis() {
  const [ouvert, setOuvert] = useState(false);

  const aller = (href: Href) => {
    setOuvert(false);
    router.push(href);
  };

  return (
    <>
      <View style={styles.rangee}>
        {FONCTIONNALITES.slice(0, NB_VISIBLES).map((f) => (
          <Tuile key={f.label} {...f} onPress={() => aller(f.href)} />
        ))}
        <Tuile label="Plus" icon="plus" couleur={Colors.yellow} fond={Colors.emerald} onPress={() => setOuvert(true)} />
      </View>

      <Modal visible={ouvert} transparent animationType="slide" onRequestClose={() => setOuvert(false)}>
        <Pressable style={styles.voile} onPress={() => setOuvert(false)} accessibilityLabel="Fermer" />
        <SafeAreaView edges={['bottom']} style={styles.feuille}>
          <View style={styles.poignee} />
          <Text style={styles.titre}>Toutes les fonctionnalités</Text>
          <View style={styles.grille}>
            {FONCTIONNALITES.map((f) => (
              <Tuile key={f.label} {...f} onPress={() => aller(f.href)} />
            ))}
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  rangee: { flexDirection: 'row', justifyContent: 'space-between' },
  tuile: { width: '25%', alignItems: 'center', gap: Spacing.one + 2 },
  carre: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.text },

  voile: { flex: 1, backgroundColor: 'rgba(13, 58, 45, 0.35)' },
  feuille: {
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
  grille: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.four },
});
