import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { PublicationCard, PublicationCardSkeleton } from '@/components/publication-card';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import type { Publication } from '@/lib/publications';

type Props = {
  titre: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  publications: Publication[];
  chargement: boolean;
  voirPlus: Href;
  onOuvrir: (p: Publication) => void;
};

const NB_MAX = 5;
const ECART = Spacing.three;

/** Section de l'accueil : quelques cartes en carrousel horizontal, puis « Voir plus ». */
export function SectionCarrousel({ titre, icon, publications, chargement, voirPlus, onOuvrir }: Props) {
  const { width } = useWindowDimensions();
  // La carte suivante dépasse un peu : on devine qu'on peut faire défiler.
  const largeur = Math.min(width * 0.78, 340);

  if (!chargement && publications.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.entete}>
        <View style={styles.titreBloc}>
          <Ionicons name={icon} size={18} color={Colors.orange} />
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
        contentContainerStyle={styles.liste}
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
    paddingHorizontal: Spacing.three,
  },
  titreBloc: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  titre: { fontFamily: Fonts.semibold, fontSize: 17, color: Colors.text },
  voirPlus: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  voirPlusTexte: { fontFamily: Fonts.semibold, fontSize: 13, color: Colors.emerald },
  liste: { paddingHorizontal: Spacing.three },
});
