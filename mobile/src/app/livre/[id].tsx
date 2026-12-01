import { Ionicons } from '@expo/vector-icons';
import type { File } from 'expo-file-system';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CouvertureLivre } from '@/components/couverture-livre';
import { Icone } from '@/components/icone';
import { VuePdf, type VuePdfHandle } from '@/components/vue-pdf';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { ZOOMS, type MessageLecteur } from '@/lib/lecteur-pdf';
import {
  basculerMarquePage,
  basculerNuitLivres,
  horsLigneDisponible,
  type Livre,
  lectureLivres,
  lectureLivresChargee,
  memoriserPage,
  tailleLisible,
  telechargerLivre,
  memoriserFiche,
  useLectureLivres,
  useLivre,
  useTelechargementsLivres,
} from '@/lib/livres';

const JOUR = {
  fond: Colors.background,
  texte: Colors.text,
  doux: Colors.textSecondary,
  barre: Colors.card,
  panneau: Colors.sand,
  bord: Colors.border,
  titre: Colors.emerald,
  accent: Colors.gold,
};
type Couleurs = Record<keyof typeof JOUR, string>;
const NUIT: Couleurs = {
  fond: '#0F1F1A',
  texte: Colors.sand,
  doux: '#9DB3A8',
  barre: Colors.emeraldDeep,
  panneau: Colors.emeraldDeep,
  bord: '#1E4A3E',
  titre: Colors.sand,
  accent: Colors.yellow,
};

// Identifiants de la base (uuid) : tout autre paramètre de route est refusé.
const ID_VALIDE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function LivreScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const valide = ID_VALIDE.test(id);
  const { livre, chargement, erreur } = useLivre(valide ? id : '');

  if (!valide || !livre) {
    return (
      <View style={styles.centre}>
        <Stack.Screen options={{ title: valide && chargement ? 'Livre' : 'Livre introuvable' }} />
        {valide && chargement ? (
          <ActivityIndicator color={Colors.emerald} />
        ) : (
          <Text style={styles.message}>{(valide && erreur) || 'Ce livre n’est plus disponible.'}</Text>
        )}
      </View>
    );
  }
  return <Lecteur key={`${livre.id}:${livre.version}`} livre={livre} />;
}

function Lecteur({ livre }: { livre: Livre }) {
  const lecture = useLectureLivres();
  const c = lecture.nuit ? NUIT : JOUR;
  const { bottom } = useSafeAreaInsets();
  const vue = useRef<VuePdfHandle>(null);

  const [fichier, setFichier] = useState<File | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [essai, setEssai] = useState(0);
  const [pages, setPages] = useState(livre.pages ?? 0);
  const [page, setPage] = useState<number | null>(null);
  const [zoom, setZoom] = useState(0);
  const [aller, setAller] = useState(false);
  const progression = useTelechargementsLivres()[livre.id];
  // Fiche gardée : le livre reste dans « En cours » et s'ouvre sans connexion.
  useEffect(() => memoriserFiche(livre), [livre]);
  const nbPages = useRef(pages);
  useEffect(() => {
    nbPages.current = pages;
  }, [pages]);

  // Page de reprise, lue une fois au montage (la progression enregistrée a pu arriver après).
  const [pageInitiale, setPageInitiale] = useState<number | null>(null);
  useEffect(() => {
    lectureLivresChargee.then(() => setPageInitiale(lectureLivres().progression[livre.id]?.page ?? 1));
  }, [livre.id]);

  // Téléphone : le PDF est téléchargé une fois, puis lu sans connexion.
  useEffect(() => {
    if (!horsLigneDisponible) return;
    let annule = false;
    telechargerLivre(livre)
      .then((f) => !annule && setFichier(f))
      .catch(() => !annule && setErreur('Le livre n’a pas pu être téléchargé. Vérifiez votre connexion.'));
    return () => {
      annule = true;
    };
  }, [livre, essai]);

  const recevoir = useCallback(
    (m: MessageLecteur) => {
      if (m.type === 'charge') {
        nbPages.current = m.pages;
        setPages(m.pages);
      } else if (m.type === 'page') {
        setPage(m.page);
        memoriserPage(livre.id, m.page, nbPages.current);
      } else if (m.type === 'erreur') setErreur('Ce PDF ne peut pas être affiché.');
    },
    [livre.id],
  );

  const marques = lecture.marquePages[livre.id] ?? [];
  const marque = page !== null && marques.includes(page);
  const pret = pageInitiale !== null && (fichier || !horsLigneDisponible);
  const pourcent = page && pages ? Math.round((page / pages) * 100) : 0;

  let corps;
  if (erreur) {
    corps = (
      <View style={styles.centre}>
        <Text style={[styles.message, { color: c.texte }]}>{erreur}</Text>
        <Pressable
          onPress={() => {
            setErreur(null);
            setEssai((n) => n + 1);
          }}
          style={styles.bouton}
          accessibilityRole="button">
          <Text style={styles.boutonTexte}>Réessayer</Text>
        </Pressable>
      </View>
    );
  } else if (!pret) {
    corps = (
      <View style={styles.centre}>
        <CouvertureLivre livre={livre} largeur={120} />
        <Text style={[styles.message, { color: c.texte }]}>
          {progression !== undefined
            ? `Téléchargement… ${Math.round(progression * 100)} %${livre.taille ? ` de ${tailleLisible(livre.taille)}` : ''}`
            : 'Ouverture du livre…'}
        </Text>
        <View style={[styles.piste, { backgroundColor: c.bord }]}>
          <View style={[styles.remplissage, { width: `${(progression ?? 0) * 100}%` }]} />
        </View>
      </View>
    );
  } else {
    corps = (
      <VuePdf
        ref={vue}
        fichier={fichier ?? undefined}
        url={livre.pdf}
        pageInitiale={pageInitiale}
        zoom={ZOOMS[zoom]}
        nuit={lecture.nuit}
        onMessage={recevoir}
      />
    );
  }

  const outils: {
    nom: string;
    label: string;
    onPress: () => void;
    actif?: boolean;
    desactive?: boolean;
    icone: React.ReactNode;
  }[] = [
    {
      nom: 'pages',
      label: 'Aller à une page',
      onPress: () => setAller(true),
      icone: <Ionicons name="list" size={24} color={c.titre} />,
    },
    {
      nom: 'moins',
      label: 'Réduire',
      desactive: zoom === 0,
      onPress: () => setZoom((z) => Math.max(0, z - 1)),
      icone: <Text style={[styles.zoomTexte, { color: zoom === 0 ? c.doux : c.titre }]}>A−</Text>,
    },
    {
      nom: 'plus',
      label: 'Agrandir',
      desactive: zoom === ZOOMS.length - 1,
      onPress: () => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1)),
      icone: (
        <Text style={[styles.zoomTexte, styles.zoomPlus, { color: zoom === ZOOMS.length - 1 ? c.doux : c.accent }]}>
          A+
        </Text>
      ),
    },
    {
      nom: 'nuit',
      label: 'Mode nuit',
      actif: lecture.nuit,
      onPress: basculerNuitLivres,
      icone: <Icone nom="mode_nuit" taille={24} couleur={lecture.nuit ? Colors.yellow : c.titre} />,
    },
    {
      nom: 'marque',
      label: marque ? 'Retirer le marque-page' : 'Marquer cette page',
      actif: marque,
      desactive: page === null,
      onPress: () => page !== null && basculerMarquePage(livre.id, page),
      icone: <Ionicons name={marque ? 'bookmark' : 'bookmark-outline'} size={24} color={marque ? c.accent : c.titre} />,
    },
  ];

  return (
    <View style={[styles.page, { backgroundColor: c.fond }]}>
      <Stack.Screen
        options={{
          title: livre.titre,
          headerStyle: { backgroundColor: c.fond },
          headerTintColor: c.titre,
        }}
      />
      <View style={styles.infos}>
        <Text style={[styles.infosTexte, { color: c.texte }]} numberOfLines={1}>
          {page ? `Page ${page} / ${pages}` : `${pages || '…'} pages`}
          {marque ? ' · marque-page' : ''}
        </Text>
        <Text style={[styles.infosTexte, { color: c.texte }]}>{page ? `${pourcent} %` : ''}</Text>
      </View>

      <View style={styles.corps}>{corps}</View>

      <View style={[styles.outilsZone, { paddingBottom: Math.max(bottom, Spacing.two) }]}>
        <View style={[styles.outils, { backgroundColor: c.barre, borderColor: c.bord }]}>
          {outils.map((o) => (
            <Pressable
              key={o.nom}
              onPress={o.onPress}
              disabled={o.desactive}
              style={({ pressed }) => [styles.outil, pressed && { opacity: 0.5 }]}
              hitSlop={4}
              accessibilityRole={o.nom === 'nuit' ? 'switch' : 'button'}
              accessibilityState={{ disabled: o.desactive, checked: o.nom === 'nuit' ? o.actif : undefined }}
              accessibilityLabel={o.label}>
              {o.icone}
            </Pressable>
          ))}
        </View>
      </View>

      {aller && (
        <AllerAPage
          c={c}
          pages={pages}
          page={page ?? 1}
          marques={marques}
          onAller={(n) => {
            setAller(false);
            vue.current?.allerA(n);
          }}
          onFermer={() => setAller(false)}
        />
      )}
    </View>
  );
}

function AllerAPage({
  c,
  pages,
  page,
  marques,
  onAller,
  onFermer,
}: {
  c: Couleurs;
  pages: number;
  page: number;
  marques: number[];
  onAller: (page: number) => void;
  onFermer: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const [saisie, setSaisie] = useState('');
  const n = Number(saisie);
  const valide = Number.isInteger(n) && n >= 1 && n <= pages;

  return (
    <Modal
      transparent
      animationType="fade"
      visible
      onRequestClose={onFermer}
      supportedOrientations={['portrait', 'landscape']}>
      <Pressable style={styles.voile} onPress={onFermer} accessibilityLabel="Fermer" />
      <View style={[styles.feuille, { backgroundColor: c.panneau, paddingBottom: Math.max(bottom, Spacing.three) }]}>
        <Text style={[styles.feuilleTitre, { color: c.titre }]}>Aller à la page</Text>
        <View style={styles.saisieLigne}>
          <TextInput
            value={saisie}
            onChangeText={(t) => setSaisie(t.replace(/\D/g, '').slice(0, 4))}
            placeholder={`${page} (1 à ${pages})`}
            placeholderTextColor={c.doux}
            keyboardType="number-pad"
            returnKeyType="go"
            onSubmitEditing={() => valide && onAller(n)}
            style={[styles.saisie, { color: c.texte, borderColor: c.bord, backgroundColor: c.fond }]}
            accessibilityLabel={`Numéro de page, de 1 à ${pages}`}
            autoFocus
          />
          <Pressable
            onPress={() => valide && onAller(n)}
            disabled={!valide}
            style={[styles.bouton, !valide && { opacity: 0.5 }]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !valide }}>
            <Text style={styles.boutonTexte}>Aller</Text>
          </Pressable>
        </View>
        <Text style={[styles.section, { color: c.titre }]}>Marque-pages</Text>
        {marques.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.puces}>
            {[1, ...marques.filter((m) => m !== 1)].map((m, i) => (
              <Pressable
                key={m}
                onPress={() => onAller(m)}
                style={[styles.puce, { borderColor: c.bord, backgroundColor: c.fond }]}
                accessibilityRole="button"
                accessibilityLabel={i === 0 ? 'Début du livre' : `Page ${m}`}>
                {i > 0 && <Ionicons name="bookmark" size={14} color={c.accent} />}
                <Text style={[styles.puceTexte, { color: c.texte }]}>{i === 0 ? 'Début' : `Page ${m}`}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Text style={[styles.aide, { color: c.doux }]}>
            Touchez le marque-page dans la barre du bas pour retrouver une page ici.
          </Text>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  message: { fontFamily: Fonts.regular, fontSize: 15, color: Colors.text, textAlign: 'center' },
  piste: { width: 200, height: 6, borderRadius: 3, overflow: 'hidden' },
  remplissage: { height: 6, backgroundColor: Colors.yellow },
  infos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three + 4,
    paddingBottom: Spacing.two,
  },
  infosTexte: { fontFamily: Fonts.regular, fontSize: 14 },
  corps: { flex: 1 },
  outilsZone: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  outils: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Radius.pill,
    height: 60,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  outil: { minWidth: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  zoomTexte: { fontFamily: Fonts.bold, fontSize: 17 },
  zoomPlus: { fontSize: 21 },
  bouton: {
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + 2,
  },
  boutonTexte: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.onYellow },
  voile: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  feuille: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  feuilleTitre: { fontFamily: Fonts.bold, fontSize: 17 },
  saisieLigne: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  saisie: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    fontFamily: Fonts.medium,
    fontSize: 16,
  },
  section: { fontFamily: Fonts.semibold, fontSize: 15 },
  puces: { gap: Spacing.two },
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  puceTexte: { fontFamily: Fonts.medium, fontSize: 14 },
  aide: { fontFamily: Fonts.regular, fontSize: 13 },
});
