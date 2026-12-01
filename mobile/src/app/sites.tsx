import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FicheSiteCarte } from '@/components/fiche-site';
import { ListePublications } from '@/components/liste-publications';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { usePublications } from '@/lib/publications';
import { rangeeCentree, useMiseEnPage } from '@/lib/mise-en-page';
import { SITES, useFichesSites } from '@/lib/sites';

/** Les 5 sites : fiche de présentation et 3 dernières publications du site choisi. */
export default function SitesScreen() {
  const [slug, setSlug] = useState(SITES[0].slug);
  const site = SITES.find((s) => s.slug === slug) ?? SITES[0];
  const etat = usePublications({ site: slug, limite: 3 });
  const fiches = useFichesSites();
  const { marge } = useMiseEnPage();
  const fiche = fiches.donnees?.find((f) => f.slug === slug);

  const choisir = (nouveau: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSlug(nouveau);
  };

  return (
    <ListePublications
      etat={etat}
      vide="Ce site ne publie pas encore d’articles ni de vidéos."
      titreFeuille="Dernières publications"
      entete={
        <View style={styles.entete}>
          {/* Référence : une rangée défilante ; la suivante dépasse pour inviter à faire glisser. */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.puces, rangeeCentree, { paddingHorizontal: marge }]}
            style={{ marginHorizontal: -marge }}>
            {SITES.map((s) => {
              const actif = s.slug === slug;
              return (
                <Pressable
                  key={s.slug}
                  onPress={() => choisir(s.slug)}
                  style={[styles.puce, actif && styles.puceActive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: actif }}>
                  <Text style={[styles.puceTexte, actif && { color: Colors.onYellow, fontFamily: Fonts.bold }]}>
                    {s.nom}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <FicheSiteCarte site={site} fiche={fiche} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  entete: { gap: Spacing.three },
  // La rangée va d'un bord à l'autre de l'écran.
  puces: { gap: Spacing.two },
  puce: {
    backgroundColor: Colors.sand,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  // Pastille active en jaune, comme la maquette « Nos sites ».
  puceActive: { backgroundColor: Colors.yellow },
  puceTexte: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.emerald },
});
