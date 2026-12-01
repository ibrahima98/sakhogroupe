import { type ComponentProps, type ReactElement, useEffect, useMemo, useRef } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { useOuvrirPublication } from '@/components/ouvrir-publication';
import { Pagination } from '@/components/pagination';
import { PublicationCard, PublicationCardSkeleton } from '@/components/publication-card';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useMiseEnPage } from '@/lib/mise-en-page';
import type { Publication } from '@/lib/publications';

type Props = {
  etat: {
    publications: Publication[];
    chargement: boolean;
    erreur: string | null;
    depuisCache: boolean;
    /** Une autre page est demandée : on montre des cartes d'attente, pas l'ancienne page. */
    perimees?: boolean;
    actualiser: () => void;
  };
  /** Listes longues : navigation par pages sous la liste. */
  pagination?: ComponentProps<typeof Pagination>;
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
export function ListePublications({
  etat,
  entete,
  pied,
  vide = 'Aucune publication pour le moment.',
  titreFeuille,
  pagination,
}: Props) {
  const { publications, chargement, erreur, depuisCache, actualiser, perimees = false } = etat;
  const liste = useRef<FlatList<(Publication | null)[]>>(null);
  // Nouvelle page : on remonte en haut de la liste.
  const page = pagination?.page;
  useEffect(() => {
    liste.current?.scrollToOffset({ offset: 0, animated: false });
  }, [page]);
  const { ouvrir, visionneuse } = useOuvrirPublication();
  const { colonnes, marge } = useMiseEnPage();
  const premierChargement = chargement && (publications.length === 0 || perimees);
  const feuille = titreFeuille !== undefined;
  // Grille : rangées de `colonnes` cartes de même largeur (1 sur téléphone, 2 ou 3 sur tablette).
  const rangees = useMemo(() => enRangees(publications, colonnes), [publications, colonnes]);
  // Avec la feuille, chaque rangée porte le fond sable pour qu'elle descende jusqu'en bas.
  const rangee = (enfant: ReactElement) => (
    <View style={[styles.rangee, { paddingHorizontal: marge }, feuille && styles.surFeuille]}>{enfant}</View>
  );

  return (
    <>
      <FlatList
        ref={liste}
        contentInsetAdjustmentBehavior="automatic"
        data={premierChargement ? [] : rangees}
        keyExtractor={(r) => r.map((p) => p?.id ?? 'vide').join('|')}
        renderItem={({ item }) =>
          rangee(
            <>
              {item.map((p, i) =>
                p ? (
                  <PublicationCard key={p.id} publication={p} onPress={ouvrir} style={styles.carte} />
                ) : (
                  <View key={`vide-${i}`} style={styles.carte} />
                ),
              )}
            </>,
          )
        }
        contentContainerStyle={feuille ? styles.contenuFeuille : styles.contenu}
        refreshControl={<RefreshControl refreshing={chargement && !premierChargement} onRefresh={actualiser} />}
        ListHeaderComponent={
          <>
            <View style={[styles.entete, { paddingHorizontal: marge }, feuille && styles.enteteFeuille]}>
              {entete}
              {erreur && <BandeauErreur erreur={erreur} depuisCache={depuisCache} onReessayer={actualiser} />}
            </View>
            {feuille && (
              <View style={[styles.hautFeuille, { paddingHorizontal: marge }]}>
                <Text style={styles.titreFeuille}>{titreFeuille}</Text>
              </View>
            )}
          </>
        }
        ListEmptyComponent={rangee(
          premierChargement ? (
            <>
              {Array.from({ length: colonnes }, (_, i) => (
                <PublicationCardSkeleton key={i} style={styles.carte} />
              ))}
            </>
          ) : erreur ? (
            <View />
          ) : (
            <Text style={styles.vide}>{vide}</Text>
          ),
        )}
        ListFooterComponent={
          feuille ? (
            <View style={styles.basFeuille}>{pied}</View>
          ) : (
            <>
              {pagination && !premierChargement && <Pagination {...pagination} />}
              {pied}
            </>
          )
        }
        ListFooterComponentStyle={feuille ? { flexGrow: 1 } : undefined}
      />
      {visionneuse}
    </>
  );
}

/** Découpe en rangées de `n` ; la dernière est complétée par des cases vides (largeurs égales). */
function enRangees<T>(elements: T[], n: number): (T | null)[][] {
  const rangees: (T | null)[][] = [];
  for (let i = 0; i < elements.length; i += n) {
    const r: (T | null)[] = elements.slice(i, i + n);
    while (r.length < n) r.push(null);
    rangees.push(r);
  }
  return rangees;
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
  enteteFeuille: { marginBottom: Spacing.four },
  hautFeuille: {
    backgroundColor: Colors.sand,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingTop: Spacing.four + Spacing.two,
    paddingBottom: Spacing.three,
  },
  titreFeuille: { fontFamily: Fonts.bold, fontSize: 20, color: Colors.emerald },
  surFeuille: { backgroundColor: Colors.sand },
  basFeuille: { flexGrow: 1, backgroundColor: Colors.sand, minHeight: Spacing.five },
  contenu: { paddingTop: Spacing.three, paddingBottom: Spacing.five },
  // Rangée de la grille ; les cartes se partagent la largeur à parts égales.
  rangee: { flexDirection: 'row', gap: Spacing.three, paddingBottom: Spacing.three },
  carte: { flex: 1 },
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
