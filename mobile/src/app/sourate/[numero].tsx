import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
  type FlatListProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icone, type NomIcone } from '@/components/icone';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import {
  aBasmala,
  BASMALA,
  basculerFavori,
  basculerMarquePage,
  basculerNuitCoran,
  basculerRepeter,
  chiffresArabes,
  contenuSourate,
  estMarquePage,
  formatTemps,
  memoriserLecture,
  numeroSourate,
  RECITATEUR,
  sourate as infoSourate,
  useLectureCoran,
  type Verset,
} from '@/lib/coran';
import { allerAuVerset, appliquerRepeter, chercher, ecouter, lectureOuPause, useAudioCoran } from '@/lib/coran-audio';
import { horsLigneDisponible, supprimerTelechargement, telecharger, useHorsLigne } from '@/lib/coran-hors-ligne';
import { LARGEUR_LECTURE, useMiseEnPage } from '@/lib/mise-en-page';

const JOUR = {
  fond: Colors.background,
  texte: Colors.text,
  arabe: Colors.emerald,
  doux: Colors.textSecondary,
  panneau: Colors.sand,
  actif: 'rgba(255, 184, 4, 0.16)',
  bord: Colors.border,
  titre: Colors.emerald,
  pastille: Colors.emerald,
};
type Couleurs = Record<keyof typeof JOUR, string>;
const NUIT: Couleurs = {
  fond: '#012018',
  texte: Colors.sand,
  arabe: '#F4EBD3',
  doux: '#9DB3A8',
  panneau: Colors.emeraldDeep,
  actif: 'rgba(255, 184, 4, 0.12)',
  bord: '#1E4A3E',
  titre: Colors.sand,
  pastille: '#2C5E4F',
};

const VISIBILITE = { itemVisiblePercentThreshold: 40 };

// Après un défilement à la main, on laisse le lecteur tranquille quelques secondes.
const PAUSE_SUIVI_MS = 6000;

export default function SourateScreen() {
  const params = useLocalSearchParams<{ numero: string; verset?: string }>();
  const numero = numeroSourate(params.numero);
  if (!numero) {
    return (
      <View style={styles.introuvable}>
        <Stack.Screen options={{ title: 'Sourate introuvable' }} />
        <Text style={styles.introuvableTexte}>Cette sourate n’existe pas.</Text>
      </View>
    );
  }
  const max = infoSourate(numero).versets;
  const verset = Math.min(Math.max(Number.parseInt(String(params.verset ?? '1'), 10) || 1, 1), max);
  return <Lecture key={numero} numero={numero} versetInitial={verset} />;
}

function Lecture({ numero, versetInitial }: { numero: number; versetInitial: number }) {
  const info = infoSourate(numero);
  const contenu = contenuSourate(numero);
  const lecture = useLectureCoran();
  const audio = useAudioCoran();
  const c: Couleurs = lecture.nuit ? NUIT : JOUR;
  const favori = lecture.favoris.includes(numero);
  const actif = audio.sourate === numero;
  const versetEnCours = actif ? audio.verset : null;

  const liste = useRef<FlatList<Verset>>(null);
  const premierVisible = useRef(versetInitial);
  const dernierGeste = useRef(0);
  const [choix, setChoix] = useState<Verset | null>(null);
  const { marge } = useMiseEnPage();

  const allerA = useCallback((index: number, animated: boolean) => {
    liste.current?.scrollToIndex({ index, animated, viewPosition: 0.2 });
  }, []);

  // Ouverture à un verset précis (reprise, juz, page, marque-page).
  useEffect(() => {
    if (versetInitial <= 1) return;
    const id = setTimeout(() => allerA(versetInitial - 1, false), 80);
    return () => clearTimeout(id);
  }, [versetInitial, allerA]);

  // Le verset récité reste à l'écran pendant l'audio.
  useEffect(() => {
    if (!versetEnCours || !audio.enLecture) return;
    if (Date.now() - dernierGeste.current < PAUSE_SUIVI_MS) return;
    allerA(versetEnCours - 1, true);
  }, [versetEnCours, audio.enLecture, allerA]);

  // Le premier verset visible sert à la reprise de lecture et au bouton Écouter.
  // Créé une seule fois : FlatList refuse que ce rappel change en cours de vie.
  const [surVisibles] = useState(() => {
    const rappel: NonNullable<FlatListProps<Verset>['onViewableItemsChanged']> = ({ viewableItems }) => {
      const premier = viewableItems.find((v) => v.isViewable && v.item);
      if (!premier?.item) return;
      premierVisible.current = premier.item.numero;
      memoriserLecture({ sourate: numero, verset: premier.item.numero });
    };
    return rappel;
  });

  const lire = () => {
    if (actif) lectureOuPause();
    else {
      dernierGeste.current = 0;
      ecouter(numero, premierVisible.current);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: Verset }) => (
      <LigneVerset
        verset={item}
        actif={item.numero === versetEnCours}
        marque={estMarquePage(lecture, { sourate: numero, verset: item.numero })}
        c={c}
        onPress={setChoix}
      />
    ),
    [versetEnCours, lecture, numero, c],
  );

  return (
    <View style={[styles.page, { backgroundColor: c.fond }]}>
      <Stack.Screen
        options={{
          title: info.nom,
          headerStyle: { backgroundColor: c.fond },
          headerTintColor: c.titre,
          headerRight: () => (
            <>
              <Pressable
                onPress={basculerNuitCoran}
                hitSlop={10}
                accessibilityRole="switch"
                accessibilityState={{ checked: lecture.nuit }}
                accessibilityLabel="Mode nuit">
                <Icone nom="mode_nuit" taille={24} couleur={c.titre} />
              </Pressable>
              <Pressable
                onPress={() => basculerFavori(numero)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityState={{ selected: favori }}
                accessibilityLabel={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
                <Ionicons name={favori ? 'bookmark' : 'bookmark-outline'} size={25} color={c.titre} />
              </Pressable>
            </>
          ),
        }}
      />

      <FlatList
        ref={liste}
        data={contenu.versets}
        keyExtractor={(v) => String(v.numero)}
        renderItem={renderItem}
        extraData={c}
        initialNumToRender={Math.min(contenu.versets.length, Math.max(12, versetInitial + 4))}
        windowSize={11}
        onViewableItemsChanged={surVisibles}
        viewabilityConfig={VISIBILITE}
        onScrollBeginDrag={() => {
          dernierGeste.current = Date.now();
        }}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          // Versets de hauteurs variables : on approche, puis on recale une fois rendus.
          liste.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
          setTimeout(() => allerA(index, false), 120);
        }}
        contentContainerStyle={[styles.contenu, { paddingHorizontal: marge }]}
        ListHeaderComponent={<EnTeteSourate numero={numero} c={c} />}
      />

      <Panneau numero={numero} c={c} onLire={lire} />

      <ActionsVerset
        verset={choix}
        numero={numero}
        c={c}
        onFermer={() => setChoix(null)}
        onEcouter={(v) => {
          dernierGeste.current = 0;
          ecouter(numero, v.numero);
        }}
      />
    </View>
  );
}

function EnTeteSourate({ numero, c }: { numero: number; c: Couleurs }) {
  const info = infoSourate(numero);
  return (
    <View style={[styles.enTete, styles.colonne]}>
      <Text style={[styles.nomArabe, { color: c.arabe }]}>{info.arabe}</Text>
      <Text style={[styles.infos, { color: c.doux }]}>
        Sourate {numero} · {info.revelation === 'mecquoise' ? 'Mecquoise' : 'Médinoise'} · {info.versets} versets
      </Text>
      {aBasmala(numero) && <Text style={[styles.basmala, { color: c.arabe }]}>{BASMALA}</Text>}
    </View>
  );
}

const LigneVerset = memo(function LigneVerset({
  verset,
  actif,
  marque,
  c,
  onPress,
}: {
  verset: Verset;
  actif: boolean;
  marque: boolean;
  c: Couleurs;
  onPress: (v: Verset) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(verset)}
      style={[styles.verset, styles.colonne, { borderBottomColor: c.bord }, actif && { backgroundColor: c.actif }]}
      accessibilityRole="button"
      accessibilityHint="Ouvre les actions du verset"
      accessibilityLabel={`Verset ${verset.numero}. ${verset.francais}`}>
      <View style={styles.versetHaut}>
        <View style={[styles.numero, { backgroundColor: actif ? Colors.yellow : c.pastille }]}>
          <Text style={[styles.numeroTexte, actif && { color: Colors.onYellow }]}>{verset.numero}</Text>
        </View>
        {marque && <Ionicons name="bookmark" size={18} color={Colors.gold} accessibilityLabel="Marque-page" />}
      </View>
      <Text style={[styles.arabe, { color: c.arabe }]}>
        {/* Espace insécable : le marqueur de fin de verset ne part jamais seul à la ligne. */}
        {`${verset.arabe}\u00A0`}
        <Text style={styles.finVerset}>{`۝${chiffresArabes(verset.numero)}`}</Text>
      </Text>
      <Text style={[styles.francais, { color: c.texte }]}>{verset.francais}</Text>
    </Pressable>
  );
});

function Panneau({ numero, c, onLire }: { numero: number; c: Couleurs; onLire: () => void }) {
  const audio = useAudioCoran();
  const { repeter } = useLectureCoran();
  const { enCours, estTelecharge } = useHorsLigne();
  const { bottom, left, right } = useSafeAreaInsets();
  const { paysage, tablette } = useMiseEnPage();
  const [largeurPiste, setLargeurPiste] = useState(0);
  const actif = audio.sourate === numero;
  const compact = paysage && !tablette;
  const duree = actif ? audio.duree : contenuSourate(numero).duree;
  const position = actif ? audio.position : 0;
  const progression = duree > 0 ? Math.min(1, position / duree) : 0;
  const telecharge = estTelecharge(numero);
  const avancement = enCours[numero];

  const basculerTelechargement = () => {
    if (avancement !== undefined) return;
    if (telecharge) {
      Alert.alert(
        'Supprimer le téléchargement ?',
        `L’audio de ${infoSourate(numero).nom} sera de nouveau lu en ligne.`,
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Supprimer', style: 'destructive', onPress: () => supprimerTelechargement(numero) },
        ],
      );
      return;
    }
    telecharger(numero).catch(() =>
      Alert.alert('Téléchargement impossible', 'Vérifiez votre connexion internet, puis réessayez.'),
    );
  };

  return (
    <View
      style={[
        styles.panneau,
        {
          backgroundColor: c.panneau,
          paddingBottom: Math.max(bottom, Spacing.three),
          paddingLeft: left + Spacing.four,
          paddingRight: right + Spacing.four,
        },
        compact && styles.panneauCompact,
      ]}>
      <View style={styles.panneauColonne}>
        {actif && audio.erreur ? (
          <Text style={styles.erreur}>{audio.erreur}</Text>
        ) : (
          <Text style={[styles.recitateur, { color: c.doux }]} numberOfLines={1}>
            {actif ? `Verset ${audio.verset} · ` : ''}Récitation de {RECITATEUR}
          </Text>
        )}
        <Pressable
          onLayout={(e) => setLargeurPiste(e.nativeEvent.layout.width)}
          onPress={(e) => {
            if (actif && largeurPiste > 0) chercher((e.nativeEvent.locationX / largeurPiste) * duree);
          }}
          disabled={!actif}
          style={styles.zonePiste}
          accessibilityRole="adjustable"
          accessibilityLabel="Position de la récitation"
          accessibilityValue={{ min: 0, max: Math.round(duree / 1000), now: Math.round(position / 1000) }}>
          <View style={[styles.piste, { backgroundColor: c.bord }]}>
            <View style={[styles.progression, { width: `${progression * 100}%` }]} />
          </View>
        </Pressable>
        <View style={styles.temps}>
          <Text style={[styles.tempsTexte, { color: c.doux }]}>{formatTemps(position)}</Text>
          <Text style={[styles.tempsTexte, { color: c.doux }]}>{formatTemps(duree)}</Text>
        </View>

        <View style={styles.commandes}>
          {horsLigneDisponible ? (
            <Pressable
              onPress={basculerTelechargement}
              style={styles.commande}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={
                telecharge
                  ? 'Audio téléchargé, toucher pour supprimer'
                  : avancement !== undefined
                    ? `Téléchargement ${Math.round(avancement * 100)} %`
                    : 'Télécharger pour écouter hors ligne'
              }>
              {avancement !== undefined ? (
                <Text style={[styles.pourcentage, { color: c.titre }]}>{Math.round(avancement * 100)} %</Text>
              ) : telecharge ? (
                <Ionicons name="checkmark-circle" size={26} color={Colors.gold} />
              ) : (
                <Icone nom="telecharger" taille={26} couleur={c.titre} />
              )}
            </Pressable>
          ) : (
            <View style={styles.commande} />
          )}
          <Commande icone="precedent" label="Verset précédent" c={c} actif={actif} onPress={() => allerAuVerset(-1)} />
          <Pressable
            onPress={onLire}
            style={[styles.lire, compact && styles.lireCompact]}
            accessibilityRole="button"
            accessibilityLabel={actif && audio.enLecture ? 'Pause' : 'Écouter la sourate'}>
            {actif && audio.chargement && !audio.erreur ? (
              <ActivityIndicator color={Colors.yellow} size="large" />
            ) : (
              <Icone nom={actif && audio.enLecture ? 'pause' : 'lecture'} taille={30} couleur={Colors.yellow} />
            )}
          </Pressable>
          <Commande icone="suivant" label="Verset suivant" c={c} actif={actif} onPress={() => allerAuVerset(1)} />
          <Pressable
            onPress={() => {
              basculerRepeter();
              appliquerRepeter(!repeter);
            }}
            style={[styles.commande, repeter && styles.commandeActive]}
            hitSlop={6}
            accessibilityRole="switch"
            accessibilityState={{ checked: repeter }}
            accessibilityLabel="Répéter la sourate">
            <Icone nom="reinitialiser" taille={24} couleur={repeter ? Colors.onYellow : c.titre} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Commande({
  icone,
  label,
  c,
  actif,
  onPress,
}: {
  icone: NomIcone;
  label: string;
  c: Couleurs;
  actif: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!actif}
      style={[styles.commande, !actif && { opacity: 0.35 }]}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ disabled: !actif }}
      accessibilityLabel={label}>
      <Icone nom={icone} taille={26} couleur={c.titre} />
    </Pressable>
  );
}

function ActionsVerset({
  verset,
  numero,
  c,
  onFermer,
  onEcouter,
}: {
  verset: Verset | null;
  numero: number;
  c: Couleurs;
  onFermer: () => void;
  onEcouter: (v: Verset) => void;
}) {
  const lecture = useLectureCoran();
  const { bottom } = useSafeAreaInsets();
  if (!verset) return null;
  const position = { sourate: numero, verset: verset.numero };
  const marque = estMarquePage(lecture, position);
  const { nom } = infoSourate(numero);

  const action = (fn: () => void) => () => {
    onFermer();
    fn();
  };

  const lignes: { icone: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }[] = [
    { icone: 'play-circle-outline', label: 'Écouter à partir de ce verset', onPress: action(() => onEcouter(verset)) },
    {
      icone: marque ? 'bookmark' : 'bookmark-outline',
      label: marque ? 'Retirer le marque-page' : 'Placer un marque-page ici',
      onPress: action(() => basculerMarquePage(position)),
    },
    {
      icone: 'share-outline',
      label: 'Partager le verset',
      onPress: action(() => {
        Share.share({
          message: `${verset.arabe}\n\n${verset.francais}\n\n— ${nom}, verset ${verset.numero}`,
        }).catch(() => {});
      }),
    },
  ];

  return (
    <Modal
      transparent
      animationType="fade"
      visible
      onRequestClose={onFermer}
      supportedOrientations={['portrait', 'landscape']}>
      <Pressable style={styles.voile} onPress={onFermer} accessibilityLabel="Fermer" />
      <View style={[styles.feuille, { backgroundColor: c.panneau, paddingBottom: Math.max(bottom, Spacing.three) }]}>
        <Text style={[styles.feuilleTitre, { color: c.titre }]}>
          {nom} · verset {verset.numero}
        </Text>
        {lignes.map((l) => (
          <Pressable
            key={l.label}
            onPress={l.onPress}
            style={({ pressed }) => [styles.feuilleLigne, { borderTopColor: c.bord }, pressed && { opacity: 0.6 }]}
            accessibilityRole="button">
            <Ionicons name={l.icone} size={24} color={c.titre} />
            <Text style={[styles.feuilleTexte, { color: c.texte }]}>{l.label}</Text>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  introuvable: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  introuvableTexte: { fontFamily: Fonts.regular, fontSize: 15, color: Colors.text },
  // Colonne de lecture confortable sur tablette, toute la largeur sur téléphone.
  colonne: { width: '100%', maxWidth: LARGEUR_LECTURE, alignSelf: 'center' },
  contenu: { paddingBottom: Spacing.four },
  enTete: { alignItems: 'center', gap: Spacing.one, paddingBottom: Spacing.three },
  nomArabe: { fontFamily: Fonts.arabicBold, fontSize: 34, lineHeight: 60 },
  infos: { fontFamily: Fonts.regular, fontSize: 13 },
  basmala: { fontFamily: Fonts.arabic, fontSize: 26, lineHeight: 52, marginTop: Spacing.three, textAlign: 'center' },
  verset: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
    gap: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.md,
  },
  versetHaut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  numero: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 6,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numeroTexte: { fontFamily: Fonts.bold, fontSize: 12, color: Colors.yellow },
  arabe: {
    fontFamily: Fonts.arabic,
    fontSize: 27,
    lineHeight: 56,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  finVerset: { color: Colors.gold },
  francais: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 24 },
  panneau: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: Spacing.three,
  },
  panneauCompact: { paddingTop: Spacing.two },
  panneauColonne: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  recitateur: { fontFamily: Fonts.regular, fontSize: 12, textAlign: 'center' },
  erreur: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.danger, textAlign: 'center' },
  zonePiste: { paddingVertical: Spacing.two + 2 },
  piste: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progression: { height: 4, backgroundColor: Colors.yellow },
  temps: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -2 },
  tempsTexte: { fontFamily: Fonts.regular, fontSize: 11 },
  commandes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.one },
  commande: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill },
  commandeActive: { backgroundColor: Colors.yellow },
  pourcentage: { fontFamily: Fonts.semibold, fontSize: 11 },
  lire: {
    width: 68,
    height: 68,
    borderRadius: Radius.pill,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  lireCompact: { width: 56, height: 56 },
  voile: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  feuille: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  feuilleTitre: { fontFamily: Fonts.bold, fontSize: 17, marginBottom: Spacing.two },
  feuilleLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  feuilleTexte: { fontFamily: Fonts.medium, fontSize: 15 },
});
