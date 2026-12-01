import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { ListePublications } from '@/components/liste-publications';
import { PAR_PAGE, usePageRoute } from '@/components/pagination';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { rangeeCentree } from '@/lib/mise-en-page';
import { type Publication, type Rubrique, usePublicationsPaginees } from '@/lib/publications';

type Filtre = 'tout' | 'videos' | 'actualites' | 'voyages' | 'cours';

const FILTRES: { id: Filtre; label: string; rubriques?: Rubrique[]; type?: Publication['type'] }[] = [
  { id: 'tout', label: 'Tout' },
  { id: 'videos', label: 'Vidéos', type: 'video' },
  { id: 'actualites', label: 'Actualités', rubriques: ['actualite'], type: 'image' },
  { id: 'voyages', label: 'Voyages', rubriques: ['voyage'] },
  { id: 'cours', label: 'Cours', rubriques: ['cours'] },
];

/** Toutes les publications des sites, page par page, avec un filtre par type de contenu. */
export default function PublicationsScreen() {
  const { filtre: brut } = useLocalSearchParams<{ filtre?: Filtre }>();
  const filtre = FILTRES.find((f) => f.id === brut) ?? FILTRES[0];
  const [page, setPage] = usePageRoute();
  const etat = usePublicationsPaginees({ rubriques: filtre.rubriques, type: filtre.type, page, parPage: PAR_PAGE });

  const choisir = (id: Filtre) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    // Nouveau filtre : on repart de la première page.
    router.setParams({ filtre: id, page: undefined });
  };

  return (
    <ListePublications
      etat={etat}
      pagination={{ page, pages: etat.pages, total: etat.total, libelle: 'publications', onChange: setPage }}
      vide="Rien dans cette catégorie pour le moment."
      entete={
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.puces, rangeeCentree]}>
          {FILTRES.map((f) => {
            const actif = f.id === filtre.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => choisir(f.id)}
                style={[styles.puce, actif && styles.puceActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: actif }}>
                <Text style={[styles.puceTexte, actif && { color: Colors.onYellow, fontFamily: Fonts.bold }]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      }
    />
  );
}

const styles = StyleSheet.create({
  puces: { gap: Spacing.two },
  puce: {
    backgroundColor: Colors.sand,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three + 2,
    paddingVertical: Spacing.two,
  },
  // Pastille active en jaune, comme la maquette « Nos sites ».
  puceActive: { backgroundColor: Colors.yellow },
  puceTexte: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.emerald },
});
