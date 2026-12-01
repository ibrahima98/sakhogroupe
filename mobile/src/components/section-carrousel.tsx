import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icone, type NomIcone } from '@/components/icone';
import { PublicationCard, PublicationCardSkeleton } from '@/components/publication-card';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { PALIERS, useMiseEnPage } from '@/lib/mise-en-page';
import type { Publication } from '@/lib/publications';

type Props = {
  titre: string;
  icon: NomIcone;
  publications: Publication[];
  chargement: boolean;
  voirPlus: Href;
  onOuvrir: (p: Publication) => void;
};

const NB_MAX = 5;
const ECART = Spacing.three;

/** Section de l'accueil : quelques cartes en carrousel horizontal, puis « Voir plus ». */
export function SectionCarrousel({ titre, icon, publications, chargement, voirPlus, onOuvrir }: Props) {
  const { largeur: ecran, marge } = useMiseEnPage();
  // Cartes visibles : 1 et un bout sur téléphone, 2 et un bout ou 3 et un bout sur tablette ;
  // la carte suivante dépasse pour inviter à faire défiler.
  // La carte suivante dépasse un peu : on devine qu'on peut faire défiler.
  const visibles = ecran >= PALIERS.large ? 3.3 : ecran >= PALIERS.moyen ? 2.3 : 1.25;
  const largeur = (ecran - marge - ECART * Math.floor(visibles)) / visibles;

  if (!chargement && publications.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={[styles.entete, { paddingHorizontal: marge }]}>
        <View style={styles.titreBloc}>
          <Icone nom={icon} taille={20} couleur={Colors.emerald} />
          <Text style={styles.titre}>{titre}</Text>
        </View>
        <Pressable
          onPress={() => router.push(voirPlus)}
          hitSlop={10}
          style={({ pressed }) => [styles.voirPlus, pressed && { opacity: 0.6 }]}
          accessibilityRole="link"
          accessibilityLabel={`Voir plus : ${titre}`}>
          <Text style={styles.voirPlusTexte}>Voir plus</Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.emerald} />
        </Pressable>
      </View>

      <FlatList
        horizontal
        data={chargement && publications.length === 0 ? [] : publications.slice(0, NB_MAX)}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PublicationCard publication={item} onPress={onOuvrir} style={{ width: largeur }} />}
        ListEmptyComponent={<PublicationCardSkeleton style={{ width: largeur }} />}
        showsHorizontalScrollIndicator={false}
        snapToInterval={largeur + ECART}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: marge }}
        ItemSeparatorComponent={() => <View style={{ width: ECART }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two + 2 },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titreBloc: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  titre: { fontFamily: Fonts.bold, fontSize: 18, color: Colors.emerald },
  voirPlus: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  voirPlusTexte: { fontFamily: Fonts.semibold, fontSize: 13, color: Colors.emerald },
});
