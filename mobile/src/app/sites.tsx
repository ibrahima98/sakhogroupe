import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { FicheSiteCarte } from '@/components/fiche-site';
import { ListePublications } from '@/components/liste-publications';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { usePublications } from '@/lib/publications';
import { SITES, useFichesSites } from '@/lib/sites';

/** Les 5 sites : fiche de présentation et 3 dernières publications du site choisi. */
export default function SitesScreen() {
  const [slug, setSlug] = useState(SITES[0].slug);
  const site = SITES.find((s) => s.slug === slug) ?? SITES[0];
  const etat = usePublications({ site: slug, limite: 3 });
  const fiches = useFichesSites();
  const fiche = fiches.donnees?.find((f) => f.slug === slug);

  const choisir = (nouveau: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSlug(nouveau);
  };

  return (
    <ListePublications
      etat={etat}
      vide="Ce site ne publie pas encore d’articles ni de vidéos."
      entete={
        <View style={styles.entete}>
          {/* Les 5 sites restent visibles d'un coup d'œil (pas de défilement horizontal). */}
          <View style={styles.puces}>
            {SITES.map((s) => {
              const actif = s.slug === slug;
              return (
                <Pressable
                  key={s.slug}
                  onPress={() => choisir(s.slug)}
                  style={[styles.puce, actif && styles.puceActive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: actif }}>
                  <Ionicons name={s.icon} size={15} color={actif ? Colors.onYellow : Colors.emerald} />
                  <Text style={[styles.puceTexte, actif && { color: Colors.onYellow, fontFamily: Fonts.bold }]}>{s.nom}</Text>
                </Pressable>
              );
            })}
          </View>

          <FicheSiteCarte site={site} fiche={fiche} />

          <Text style={styles.titre}>Dernières publications</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  entete: { gap: Spacing.three },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    backgroundColor: Colors.sand,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  // Pastille active en jaune, comme la maquette « Nos sites ».
  puceActive: { backgroundColor: Colors.yellow },
  puceTexte: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.emerald },
  titre: { fontFamily: Fonts.semibold, fontSize: 16, color: Colors.text },
});
