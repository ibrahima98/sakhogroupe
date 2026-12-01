import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CarteSourate, ouvrirSourate } from '@/components/carte-sourate';
import { Icone } from '@/components/icone';
import { Rosace } from '@/components/illustrations';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import {
  basculerMarquePage,
  JUZ,
  NB_SOURATES,
  PAGES,
  type Position,
  rechercherSourates,
  sourate,
  useLectureCoran,
} from '@/lib/coran';
import { blocControles, PALIERS, useMiseEnPage } from '@/lib/mise-en-page';

type Onglet = 'sourate' | 'juz' | 'page' | 'favoris';
const ONGLETS: { id: Onglet; label: string; recherche: string }[] = [
  { id: 'sourate', label: 'Sourate', recherche: 'Nom ou numéro de sourate' },
  { id: 'juz', label: 'Juz', recherche: 'Numéro de juz (1 à 30)' },
  { id: 'page', label: 'Page', recherche: 'Numéro de page (1 à 604)' },
  { id: 'favoris', label: 'Favoris', recherche: 'Nom de sourate' },
];

const ESPACE = Spacing.three - 4;
const lieu = ({ sourate: s, verset }: Position) => `${sourate(s).nom}, verset ${verset}`;

export default function CoranScreen() {
  const [onglet, setOnglet] = useState<Onglet>('sourate');
  const [recherche, setRecherche] = useState('');
  const [rechercheOuverte, setRechercheOuverte] = useState(false);
  const { favoris, marquePages, derniere } = useLectureCoran();
  const { largeur, marge } = useMiseEnPage();
  const insets = useSafeAreaInsets();

  // Grille : 2 colonnes sur téléphone (maquette), plus sur tablette et en paysage.
  const utile = largeur - insets.left - insets.right - 2 * marge;
  const colonnes = utile >= PALIERS.large - 60 ? 5 : utile >= PALIERS.moyen ? 4 : utile >= 520 ? 3 : 2;
  const largeurCarte = Math.floor((utile - ESPACE * (colonnes - 1)) / colonnes);
  const colonnesListe = utile >= PALIERS.large - 60 ? 3 : utile >= 520 ? 2 : 1;
  const largeurLigne = Math.floor((utile - ESPACE * (colonnesListe - 1)) / colonnesListe);

  const q = recherche.trim();
  // Juz et pages : recherche par numéro (« 6 » trouve 6, 60 à 69…).
  const filtreNombre = <T,>(liste: T[], cle: (t: T) => number) =>
    q ? liste.filter((t) => /^\d+$/.test(q) && String(cle(t)).startsWith(String(Number(q)))) : liste;

  const changerOnglet = (id: Onglet) => {
    setOnglet(id);
    setRecherche('');
  };

  const entete = (
    <View style={[styles.entete, { paddingHorizontal: marge }]}>
      <View style={styles.titreLigne}>
        <Text style={styles.titrePage} accessibilityRole="header">
          Le Saint Coran
        </Text>
        <Pressable
          onPress={() => {
            setRechercheOuverte((o) => !o);
            setRecherche('');
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={rechercheOuverte ? 'Fermer la recherche' : 'Rechercher'}>
          {rechercheOuverte ? (
            <Ionicons name="close" size={26} color={Colors.emerald} />
          ) : (
            <Icone nom="recherche" taille={26} />
          )}
        </Pressable>
      </View>

      <View style={[styles.controles, blocControles]}>
        {rechercheOuverte && (
          <View style={styles.recherche}>
            <Icone nom="recherche" taille={18} couleur={Colors.textSecondary} />
            <TextInput
              value={recherche}
              onChangeText={(t) => setRecherche(t.slice(0, 40))}
              placeholder={ONGLETS.find((o) => o.id === onglet)?.recherche}
              placeholderTextColor={Colors.textSecondary}
              style={styles.champ}
              autoFocus
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              keyboardType={onglet === 'juz' || onglet === 'page' ? 'number-pad' : 'default'}
              accessibilityLabel="Recherche"
            />
          </View>
        )}

        {/* Quatre onglets répartis sur la largeur : toujours visibles, même sur petit téléphone. */}
        <View style={styles.onglets} role="tablist">
          {ONGLETS.map(({ id, label }) => {
            const actif = id === onglet;
            return (
              <Pressable
                key={id}
                onPress={() => changerOnglet(id)}
                style={[styles.onglet, actif && styles.ongletActif]}
                role="tab"
                accessibilityState={{ selected: actif }}>
                <Text style={[styles.ongletTexte, actif && styles.ongletTexteActif]} numberOfLines={1}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.sousTitre, largeur >= PALIERS.moyen && styles.centre]}>
          {NB_SOURATES} sourates · lecture et version audio
        </Text>
      </View>
    </View>
  );

  const vide = (texte: string) => <Text style={styles.vide}>{texte}</Text>;
  const listeProps = {
    keyboardShouldPersistTaps: 'handled' as const,
    keyboardDismissMode: 'on-drag' as const,
    contentContainerStyle: [styles.liste, { paddingHorizontal: marge }],
  };

  let contenu;
  if (onglet === 'sourate') {
    const sourates = rechercherSourates(recherche);
    contenu = (
      <FlatList
        key={`sourates-${colonnes}`}
        data={sourates}
        numColumns={colonnes}
        keyExtractor={(s) => String(s.numero)}
        columnWrapperStyle={colonnes > 1 ? { gap: ESPACE } : undefined}
        renderItem={({ item }) => <CarteSourate sourate={item} largeur={largeurCarte} />}
        ListHeaderComponent={
          derniere && !q ? (
            <Pressable
              style={styles.reprise}
              onPress={() => ouvrirSourate(derniere)}
              accessibilityRole="button"
              accessibilityLabel={`Reprendre la lecture : ${lieu(derniere)}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.repriseLabel}>REPRENDRE LA LECTURE</Text>
                <Text style={styles.repriseTexte}>{lieu(derniere)}</Text>
              </View>
              <Icone nom="coran" taille={26} couleur={Colors.yellow} />
            </Pressable>
          ) : undefined
        }
        ListEmptyComponent={vide(`Aucune sourate ne correspond à « ${q} ».`)}
        {...listeProps}
      />
    );
  } else if (onglet === 'juz') {
    contenu = (
      <FlatList
        key={`juz-${colonnesListe}`}
        data={filtreNombre(JUZ, (j) => j.juz)}
        numColumns={colonnesListe}
        keyExtractor={(j) => String(j.juz)}
        columnWrapperStyle={colonnesListe > 1 ? { gap: ESPACE } : undefined}
        renderItem={({ item }) => (
          <Ligne
            largeur={largeurLigne}
            pastille={String(item.juz)}
            titre={`Juz ${item.juz}`}
            detail={`Commence à ${lieu(item)}`}
            onPress={() => ouvrirSourate(item)}
          />
        )}
        ListEmptyComponent={vide('Les juz vont de 1 à 30.')}
        {...listeProps}
      />
    );
  } else if (onglet === 'page') {
    contenu = (
      <FlatList
        key={`pages-${colonnesListe}`}
        data={filtreNombre(PAGES, (p) => p.page)}
        numColumns={colonnesListe}
        keyExtractor={(p) => String(p.page)}
        columnWrapperStyle={colonnesListe > 1 ? { gap: ESPACE } : undefined}
        initialNumToRender={20}
        renderItem={({ item }) => (
          <Ligne
            largeur={largeurLigne}
            pastille={String(item.page)}
            titre={`Page ${item.page}`}
            detail={lieu(item)}
            onPress={() => ouvrirSourate(item)}
          />
        )}
        ListEmptyComponent={vide('Les pages vont de 1 à 604 (moushaf de Médine).')}
        {...listeProps}
      />
    );
  } else {
    const sourates = rechercherSourates(recherche).filter((s) => favoris.includes(s.numero));
    contenu = (
      <ScrollView {...listeProps}>
        <Text style={styles.section}>Sourates favorites</Text>
        {sourates.length ? (
          <View style={styles.grille}>
            {sourates.map((s) => (
              <CarteSourate key={s.numero} sourate={s} largeur={largeurCarte} />
            ))}
          </View>
        ) : (
          vide(
            favoris.length
              ? `Aucune sourate favorite ne correspond à « ${q} ».`
              : 'Touchez le marque-page en haut d’une sourate pour l’ajouter ici.',
          )
        )}

        <Text style={styles.section}>Marque-pages</Text>
        {marquePages.length ? (
          <View style={styles.grille}>
            {marquePages.map((m) => (
              <Ligne
                key={`${m.sourate}:${m.verset}`}
                largeur={largeurLigne}
                pastille={String(m.verset)}
                titre={sourate(m.sourate).nom}
                detail={`Verset ${m.verset} · ajouté le ${new Date(m.date).toLocaleDateString('fr-FR')}`}
                onPress={() => ouvrirSourate(m)}
                onSupprimer={() => basculerMarquePage(m)}
              />
            ))}
          </View>
        ) : (
          vide('Touchez un verset pendant la lecture pour y placer un marque-page.')
        )}
      </ScrollView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Rosace />
      {entete}
      {contenu}
    </SafeAreaView>
  );
}

function Ligne({
  largeur,
  pastille,
  titre,
  detail,
  onPress,
  onSupprimer,
}: {
  largeur: number;
  pastille: string;
  titre: string;
  detail: string;
  onPress: () => void;
  onSupprimer?: () => void;
}) {
  return (
    <View style={[styles.ligne, { width: largeur }]}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.ligneOuvrir, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`${titre}, ${detail}`}>
        <View style={styles.pastille}>
          <Text style={styles.pastilleTexte} numberOfLines={1} adjustsFontSizeToFit>
            {pastille}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.ligneTitre} numberOfLines={1}>
            {titre}
          </Text>
          <Text style={styles.ligneDetail} numberOfLines={1}>
            {detail}
          </Text>
        </View>
        {!onSupprimer && <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />}
      </Pressable>
      {onSupprimer && (
        <Pressable
          onPress={onSupprimer}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Retirer le marque-page ${titre}, ${detail}`}>
          <Ionicons name="close" size={20} color={Colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
  entete: { paddingTop: Spacing.three, gap: Spacing.three },
  titreLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titrePage: { fontFamily: Fonts.bold, fontSize: 24, color: Colors.emerald },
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
  controles: { gap: Spacing.three },
  centre: { textAlign: 'center' },
  onglets: { flexDirection: 'row', gap: Spacing.two },
  onglet: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.sand,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.one,
    paddingVertical: Spacing.two + 2,
  },
  ongletActif: { backgroundColor: Colors.yellow },
  ongletTexte: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.text },
  ongletTexteActif: { fontFamily: Fonts.bold, color: Colors.onYellow },
  sousTitre: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.text, marginBottom: Spacing.two },
  liste: { gap: ESPACE, paddingBottom: Spacing.four },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACE },
  section: { fontFamily: Fonts.semibold, fontSize: 16, color: Colors.emerald, marginTop: Spacing.two },
  vide: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, paddingVertical: Spacing.two },
  reprise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: Colors.emerald,
    borderRadius: Radius.panel,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - 2,
  },
  repriseLabel: { fontFamily: Fonts.bold, fontSize: 10, letterSpacing: 0.8, color: Colors.yellow },
  repriseTexte: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.card },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: Spacing.two + 2,
  },
  ligneOuvrir: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  pastille: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  pastilleTexte: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.yellow },
  ligneTitre: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.emerald },
  ligneDetail: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
});
