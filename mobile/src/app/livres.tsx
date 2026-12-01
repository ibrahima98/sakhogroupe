import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CouvertureLivre } from '@/components/couverture-livre';
import { Icone } from '@/components/icone';
import { ListePublications } from '@/components/liste-publications';
import { PAR_PAGE, Pagination, paginerLocal, usePageRoute } from '@/components/pagination';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import {
  estTelecharge,
  horsLigneDisponible,
  type Livre,
  memoriserFiche,
  nomsLangues,
  partLue,
  rechercherLivres,
  supprimerLivre,
  useLectureLivres,
  useLivres,
  useTelechargementsLivres,
} from '@/lib/livres';
import { blocControles, useMiseEnPage } from '@/lib/mise-en-page';
import { usePublicationsPaginees } from '@/lib/publications';

type Onglet = 'livres' | 'cours';
type Filtre = 'tous' | 'en-cours' | 'telecharges';

const FILTRES: { id: Filtre; label: string }[] = [
  { id: 'tous', label: 'Tous' },
  { id: 'en-cours', label: 'En cours' },
  // Le web lit les livres en ligne : rien n'y est téléchargé.
  ...(horsLigneDisponible ? [{ id: 'telecharges' as const, label: 'Téléchargés' }] : []),
];

const ESPACE = Spacing.three - 4;

function Choix({ onglet }: { onglet: Onglet }) {
  return (
    <View style={styles.choix}>
      {(['livres', 'cours'] as const).map((o) => {
        const actif = o === onglet;
        return (
          <Pressable
            key={o}
            onPress={() => router.setParams({ onglet: o, page: undefined })}
            style={[styles.option, actif && styles.optionActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: actif }}>
            <Ionicons
              name={o === 'livres' ? 'book-outline' : 'play-circle-outline'}
              size={18}
              color={actif ? Colors.card : Colors.emerald}
            />
            <Text style={[styles.optionTexte, actif && { color: Colors.card }]}>
              {o === 'livres' ? 'Livres' : 'Cours'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Cours() {
  // Cours des sites Moodle (Almadina University, ICFA) ; ceux de l'admin viendront s'ajouter.
  const [page, setPage] = usePageRoute();
  const etat = usePublicationsPaginees({ rubriques: ['cours'], page, parPage: PAR_PAGE });
  return (
    <ListePublications
      etat={etat}
      pagination={{ page, pages: etat.pages, total: etat.total, libelle: 'cours', onChange: setPage }}
      vide="Aucun cours pour le moment."
      entete={
        <View style={[styles.enteteCours, blocControles]}>
          <Choix onglet="cours" />
          <Text style={[styles.note, styles.centre]}>
            Cours proposés par Almadina University et ICFA Institute. L’inscription se fait sur leur site.
          </Text>
        </View>
      }
    />
  );
}

const ouvrirLivre = (livre: Livre) => {
  memoriserFiche(livre);
  router.push({ pathname: '/livre/[id]', params: { id: livre.id } });
};

function CarteLivre({ livre, largeur, onSupprimer }: { livre: Livre; largeur: number; onSupprimer?: () => void }) {
  const { progression } = useLectureLivres();
  const telechargement = useTelechargementsLivres()[livre.id];
  const p = progression[livre.id];
  const part = partLue(p);
  const etat =
    telechargement !== undefined
      ? `Téléchargement… ${Math.round(telechargement * 100)} %`
      : p
        ? `${Math.max(1, Math.round(part * 100))} % lu`
        : 'Pas encore ouvert';
  const detail = [livre.rubrique, nomsLangues(livre.langues)].filter(Boolean).join(' · ');

  return (
    <View style={[styles.carte, { width: largeur }]}>
      <Pressable
        onPress={() => ouvrirLivre(livre)}
        style={({ pressed }) => [styles.carteOuvrir, pressed && { opacity: 0.75 }]}
        accessibilityRole="button"
        accessibilityLabel={`${livre.titre}, ${detail}, ${etat}`}>
        <CouvertureLivre livre={livre} largeur={92} />
        <View style={styles.carteTextes}>
          <Text style={styles.surtitre}>PDF · {livre.pages ?? '?'} PAGES</Text>
          <Text style={styles.titre} numberOfLines={2}>
            {livre.titre}
          </Text>
          <Text style={styles.detail} numberOfLines={1}>
            {detail}
          </Text>
          <View style={styles.piste}>
            <View style={[styles.progression, { width: `${part * 100}%` }]} />
          </View>
          <View style={styles.basCarte}>
            <Text style={styles.etat} numberOfLines={1}>
              {etat}
            </Text>
            <View style={styles.lire}>
              <Text style={styles.lireTexte}>{p ? 'Reprendre' : 'Lire'}</Text>
            </View>
          </View>
        </View>
      </Pressable>
      {onSupprimer && (
        <Pressable
          onPress={onSupprimer}
          style={styles.supprimer}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Supprimer ${livre.titre} du téléphone`}>
          <Ionicons name="trash-outline" size={18} color={Colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

function Livres() {
  const lecture = useLectureLivres();
  const [filtre, setFiltre] = useState<Filtre>('tous');
  const [page, setPage] = usePageRoute();
  const [saisie, setSaisie] = useState('');
  const [q, setQ] = useState('');
  const { largeur, marge, colonnes } = useMiseEnPage();
  const insets = useSafeAreaInsets();
  const liste = useRef<FlatList<Livre>>(null);

  // La recherche part au serveur 300 ms après la dernière frappe, et repart de la page 1.
  useEffect(() => {
    const minuterie = setTimeout(() => {
      const nouvelle = saisie.trim();
      if (nouvelle === q) return;
      setQ(nouvelle);
      setPage(1);
    }, 300);
    return () => clearTimeout(minuterie);
  }, [saisie, q, setPage]);

  // « Tous » : une page du catalogue du serveur ; « En cours » et « Téléchargés » : fiches gardées
  // sur le téléphone (lisibles hors ligne), découpées en pages de la même façon.
  const enLigne = useLivres({ page, parPage: PAR_PAGE, q });
  const locaux =
    filtre === 'en-cours'
      ? Object.values(lecture.fiches)
          .filter((l) => lecture.progression[l.id])
          .sort((a, b) => lecture.progression[b.id].date.localeCompare(lecture.progression[a.id].date))
      : Object.values(lecture.fiches).filter((l) => estTelecharge(l, lecture));
  const local = paginerLocal(rechercherLivres(locaux, q), page);
  const surServeur = filtre === 'tous';
  const { livres, total, pages } = surServeur ? enLigne : { ...local, livres: local.elements };
  const chargement = surServeur && enLigne.chargement;
  const erreur = surServeur ? enLigne.erreur : null;
  const attente = chargement && (enLigne.perimees || !livres.length);

  // Nouvelle page : retour en haut. Page au-delà de la fin (livres retirés) : dernière page.
  useEffect(() => {
    liste.current?.scrollToOffset({ offset: 0, animated: false });
  }, [page, filtre]);
  useEffect(() => {
    if (!chargement && page > pages) setPage(pages);
  }, [chargement, page, pages, setPage]);

  const choisirFiltre = (f: Filtre) => {
    setFiltre(f);
    setPage(1);
  };

  const utile = Math.min(largeur - insets.left - insets.right - 2 * marge, 1240);
  const largeurCarte = Math.floor((utile - ESPACE * (colonnes - 1)) / colonnes);

  const vide = attente
    ? null
    : erreur && !livres.length
      ? erreur
      : q
        ? `Aucun livre ne correspond à « ${q} ».`
        : filtre === 'en-cours'
          ? 'Les livres que vous ouvrez apparaîtront ici, avec votre page.'
          : filtre === 'telecharges'
            ? 'Un livre ouvert une fois reste lisible sans connexion.'
            : 'Aucun livre pour le moment.';

  return (
    <FlatList
      ref={liste}
      key={`livres-${colonnes}`}
      style={styles.page}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.liste, { paddingHorizontal: marge }]}
      data={attente ? [] : livres}
      numColumns={colonnes}
      keyExtractor={(l) => l.id}
      columnWrapperStyle={colonnes > 1 ? { gap: ESPACE, width: utile, alignSelf: 'center' } : undefined}
      onRefresh={surServeur ? enLigne.actualiser : undefined}
      refreshing={chargement && !attente}
      renderItem={({ item }) => (
        <CarteLivre
          livre={item}
          largeur={largeurCarte}
          onSupprimer={filtre === 'telecharges' ? () => supprimerLivre(item.id) : undefined}
        />
      )}
      ListHeaderComponent={
        <View style={[styles.entete, blocControles]}>
          <Choix onglet="livres" />
          <View style={styles.recherche}>
            <Icone nom="recherche" taille={18} couleur={Colors.textSecondary} />
            <TextInput
              value={saisie}
              onChangeText={(t) => setSaisie(t.slice(0, 60))}
              placeholder="Titre, auteur ou thème"
              placeholderTextColor={Colors.textSecondary}
              style={styles.champ}
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Rechercher un livre"
            />
            {!!saisie && (
              <Pressable onPress={() => setSaisie('')} hitSlop={10} accessibilityLabel="Effacer la recherche">
                <Ionicons name="close-circle" size={18} color={Colors.textSecondary} />
              </Pressable>
            )}
          </View>
          <View style={styles.filtres} role="tablist">
            {FILTRES.map(({ id, label }) => {
              const actif = id === filtre;
              return (
                <Pressable
                  key={id}
                  onPress={() => choisirFiltre(id)}
                  style={[styles.filtre, actif && styles.filtreActif]}
                  role="tab"
                  accessibilityState={{ selected: actif }}>
                  <Text style={[styles.filtreTexte, actif && styles.filtreTexteActif]} numberOfLines={1}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {surServeur && enLigne.depuisCache && (
            <Text style={styles.note}>Hors connexion : dernière liste enregistrée.</Text>
          )}
          {attente && <ActivityIndicator color={Colors.emerald} style={{ marginTop: Spacing.five }} />}
        </View>
      }
      ListEmptyComponent={
        vide ? (
          <View style={styles.videBloc}>
            <Text style={styles.vide}>{vide}</Text>
            {erreur && !livres.length && (
              <Pressable onPress={enLigne.actualiser} style={styles.reessayer} accessibilityRole="button">
                <Text style={styles.lireTexte}>Réessayer</Text>
              </Pressable>
            )}
          </View>
        ) : undefined
      }
      ListFooterComponent={
        attente ? undefined : <Pagination page={page} pages={pages} total={total} libelle="livres" onChange={setPage} />
      }
    />
  );
}

export default function LivresScreen() {
  const { onglet } = useLocalSearchParams<{ onglet?: Onglet }>();
  return onglet === 'cours' ? <Cours /> : <Livres />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.background },
  liste: { gap: ESPACE, paddingTop: Spacing.three, paddingBottom: Spacing.five },
  entete: { gap: Spacing.three, marginBottom: Spacing.one },
  enteteCours: { gap: Spacing.three },
  centre: { textAlign: 'center' },
  choix: { flexDirection: 'row', backgroundColor: Colors.sand, borderRadius: Radius.pill, padding: 4 },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one + 2,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
  },
  optionActive: { backgroundColor: Colors.emerald },
  optionTexte: { fontFamily: Fonts.semibold, fontSize: 14, color: Colors.emerald },
  note: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary },
  recherche: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.three,
    height: 44,
  },
  champ: { flex: 1, fontFamily: Fonts.regular, fontSize: 15, color: Colors.text, paddingVertical: 0 },
  filtres: { flexDirection: 'row', gap: Spacing.two },
  filtre: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.sand,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.one,
    paddingVertical: Spacing.two + 2,
  },
  filtreActif: { backgroundColor: Colors.yellow },
  filtreTexte: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.text },
  filtreTexteActif: { fontFamily: Fonts.bold, color: Colors.onYellow },
  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    alignSelf: 'center',
  },
  carteOuvrir: { flexDirection: 'row', gap: Spacing.three, padding: Spacing.three - 2 },
  carteTextes: { flex: 1, gap: 3, justifyContent: 'center' },
  surtitre: { fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 1, color: Colors.gold },
  titre: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 21, color: Colors.emerald, paddingRight: Spacing.four },
  detail: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  piste: { height: 6, borderRadius: 3, backgroundColor: '#E1E8E4', marginTop: Spacing.two, overflow: 'hidden' },
  progression: { height: 6, borderRadius: 3, backgroundColor: Colors.emerald },
  basCarte: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    marginTop: 4,
  },
  etat: { flex: 1, fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  lire: {
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
  },
  lireTexte: { fontFamily: Fonts.bold, fontSize: 13, color: Colors.onYellow },
  supprimer: { position: 'absolute', top: Spacing.two + 2, right: Spacing.two + 2, padding: 4 },
  videBloc: { alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.five },
  vide: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  reessayer: {
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
});
