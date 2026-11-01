import type { ReactElement } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { useOuvrirPublication } from '@/components/ouvrir-publication';
import { PublicationCard, PublicationCardSkeleton } from '@/components/publication-card';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import type { usePublications } from '@/lib/publications';

type Props = {
  etat: ReturnType<typeof usePublications>;
  entete?: ReactElement;
  pied?: ReactElement;
  vide?: string;
  /** Titre de la feuille sable sur laquelle s'affiche la liste (page Sites de la référence). */
  titreFeuille?: string;
};

/**
 * Liste de publications commune (sites, cours, voyage, publications) : cartes grisées au
 * chargement, erreur avec « Réessayer », mémoire hors ligne, tirer pour actualiser.
 * Une vidéo s'ouvre dans le lecteur du site, une photo s'affiche en grand.
 */
export function ListePublications({ etat, entete, pied, vide = 'Aucune publication pour le moment.', titreFeuille }: Props) {
  const { publications, chargement, erreur, depuisCache, actualiser } = etat;
  const { ouvrir, visionneuse } = useOuvrirPublication();
  const premierChargement = chargement && publications.length === 0;
  const feuille = titreFeuille !== undefined;
  // Avec la feuille, chaque élément porte le fond sable pour qu'elle descende jusqu'en bas.
  const surFeuille = (enfant: ReactElement) => (feuille ? <View style={styles.surFeuille}>{enfant}</View> : enfant);

  return (
    <>
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={premierChargement ? [] : publications}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => surFeuille(<PublicationCard publication={item} onPress={ouvrir} />)}
        contentContainerStyle={feuille ? styles.contenuFeuille : styles.contenu}
        ItemSeparatorComponent={feuille ? undefined : () => <View style={{ height: Spacing.three }} />}
        refreshControl={<RefreshControl refreshing={chargement && !premierChargement} onRefresh={actualiser} />}
        ListHeaderComponent={
          <>
            <View style={[styles.entete, feuille && styles.enteteFeuille]}>
              {entete}
              {erreur && <BandeauErreur erreur={erreur} depuisCache={depuisCache} onReessayer={actualiser} />}
            </View>
            {feuille && (
              <View style={styles.hautFeuille}>
                <Text style={styles.titreFeuille}>{titreFeuille}</Text>
              </View>
            )}
          </>
        }
        ListEmptyComponent={surFeuille(
          premierChargement ? (
            <View style={{ gap: Spacing.three }}>
              <PublicationCardSkeleton />
              <PublicationCardSkeleton />
            </View>
          ) : erreur ? (
            <View />
          ) : (
            <Text style={styles.vide}>{vide}</Text>
          ),
        )}
        ListFooterComponent={feuille ? <View style={styles.basFeuille}>{pied}</View> : pied}
        ListFooterComponentStyle={feuille ? { flexGrow: 1 } : undefined}
      />
      {visionneuse}
    </>
  );
}

/** Erreur de chargement, ou rappel qu'on affiche la mémoire hors ligne, avec « Réessayer ». */
export function BandeauErreur({
  erreur,
  depuisCache,
  onReessayer,
}: {
  erreur: string;
  depuisCache: boolean;
  onReessayer: () => void;
}) {
  return (
    <View style={styles.erreur}>
      <Text style={styles.erreurTexte}>
        {depuisCache
          ? 'Hors ligne : voici les dernières publications gardées en mémoire.'
          : `Impossible de charger les publications. ${erreur}`}
      </Text>
      <Pressable onPress={onReessayer} style={styles.reessayer}>
        <Text style={styles.reessayerTexte}>Réessayer</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenuFeuille: { flexGrow: 1, paddingTop: Spacing.three },
  enteteFeuille: { paddingHorizontal: Spacing.three + 6, marginBottom: Spacing.four },
  hautFeuille: {
    backgroundColor: Colors.sand,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: Spacing.three + 6,
    paddingTop: Spacing.four + Spacing.two,
    paddingBottom: Spacing.three,
  },
  titreFeuille: { fontFamily: Fonts.bold, fontSize: 20, color: Colors.emerald },
  surFeuille: { backgroundColor: Colors.sand, paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
  basFeuille: { flexGrow: 1, backgroundColor: Colors.sand, minHeight: Spacing.five },
  contenu: { padding: Spacing.three, paddingBottom: Spacing.five },
  entete: { gap: Spacing.three, marginBottom: Spacing.three },
  erreur: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.two },
  erreurTexte: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.danger },
  reessayer: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
  },
  reessayerTexte: { fontFamily: Fonts.bold, fontSize: 13, color: Colors.onYellow },
  vide: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
});
