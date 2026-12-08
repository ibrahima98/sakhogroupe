import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeuilleLieu } from '@/components/choix-lieu';
import { Mosquee, Rosace } from '@/components/illustrations';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { activerPosition } from '@/lib/localisation';
import { useMiseEnPage } from '@/lib/mise-en-page';
import { modifierPreferences } from '@/lib/preferences';
import { autoriserRappels, rappelsDisponibles } from '@/lib/rappels';

type Etape = {
  titre: string;
  texte: string;
  illustration: (taille: number) => ReactNode;
};

type NomIonicon = ComponentProps<typeof Ionicons>['name'];

function Pastille({ icone, taille }: { icone: NomIonicon; taille: number }) {
  return (
    <View style={[styles.pastille, { width: taille, height: taille, borderRadius: taille / 2 }]}>
      <Ionicons name={icone} size={taille * 0.42} color={Colors.emerald} />
    </View>
  );
}

function Contenus({ taille }: { taille: number }) {
  const cote = Math.round(taille * 0.46);
  const icones: NomIonicon[] = ['book-outline', 'headset-outline', 'document-text-outline', 'play-outline'];
  return (
    <View style={[styles.contenus, { width: cote * 2 + Spacing.three }]}>
      {icones.map((icone) => (
        <View key={icone} style={[styles.contenu, { width: cote, height: cote }]}>
          <Ionicons name={icone} size={cote * 0.48} color={Colors.emerald} />
        </View>
      ))}
    </View>
  );
}

// Maquette validée le 8 décembre 2026 : 4 écrans, autorisations demandées en contexte.
const ETAPES: Etape[] = [
  {
    titre: 'Bienvenue sur Sakho Group',
    texte: 'Prières, Coran, livres et actualités de la communauté, réunis dans une seule application.',
    illustration: (taille) => <Mosquee largeur={taille} />,
  },
  {
    titre: 'L’heure exacte de chaque prière',
    texte: 'Votre position sert uniquement à calculer les horaires. Elle reste sur votre téléphone.',
    illustration: (taille) => <Pastille icone="location-outline" taille={taille} />,
  },
  {
    titre: 'Ne manquez aucune prière',
    texte: 'Un rappel discret à l’heure de Fajr, Dhuhr, Asr, Maghrib et Isha. Modifiable à tout moment.',
    illustration: (taille) => <Pastille icone="notifications-outline" taille={taille} />,
  },
  {
    titre: 'Votre communauté, partout',
    texte:
      'Lisez et écoutez le Coran et ouvrez les livres, même sans réseau. Regardez aussi les vidéos des chaînes de la communauté.',
    illustration: (taille) => <Contenus taille={taille} />,
  },
];

const DERNIERE = ETAPES.length - 1;

/** Présentation du premier lancement (revue depuis « À propos »). */
export default function BienvenueScreen() {
  const { largeur, hauteur, paysage, tablette } = useMiseEnPage();
  const defilement = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [attente, setAttente] = useState(false);
  const [villes, setVilles] = useState(false);
  const [mouvementReduit, setMouvementReduit] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setMouvementReduit);
    const abonnement = AccessibilityInfo.addEventListener('reduceMotionChanged', setMouvementReduit);
    return () => abonnement.remove();
  }, []);

  // Rotation ou multifenêtre : on reste sur la même étape.
  useEffect(() => {
    defilement.current?.scrollTo({ x: index * largeur, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [largeur]);

  const allerA = (n: number) => {
    const cible = Math.min(Math.max(n, 0), DERNIERE);
    setIndex(cible);
    defilement.current?.scrollTo({ x: cible * largeur, animated: !mouvementReduit });
    AccessibilityInfo.announceForAccessibility(`Étape ${cible + 1} sur ${ETAPES.length}. ${ETAPES[cible].titre}`);
  };

  const suivant = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    allerA(index + 1);
  };

  const terminer = () => {
    modifierPreferences({ presentationVue: true });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const apresDefilement = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const n = Math.round(e.nativeEvent.contentOffset.x / largeur);
    if (n !== index) setIndex(Math.min(Math.max(n, 0), DERNIERE));
  };

  const demander = async (action: () => Promise<unknown>) => {
    setAttente(true);
    try {
      await action();
    } finally {
      setAttente(false);
      allerA(index + 1);
    }
  };

  // Libellés des boutons de chaque étape (bouton principal, action secondaire).
  const rappels = rappelsDisponibles && index === 2;
  const principal = ['Suivant', 'Activer la localisation', rappels ? 'Activer les rappels' : 'Suivant', 'Commencer'][
    index
  ];
  const secondaire = index === 1 ? 'Choisir une ville' : rappels ? 'Plus tard' : null;

  const surPrincipal = () => {
    if (index === 1) demander(activerPosition);
    else if (rappels) demander(autoriserRappels);
    else if (index === DERNIERE) terminer();
    else suivant();
  };
  const surSecondaire = () => (index === 1 ? setVilles(true) : suivant());

  // Illustration à l'échelle de l'écran : plus petite en paysage sur téléphone.
  const illustration = Math.round(Math.min(tablette ? 220 : 180, hauteur * (paysage && !tablette ? 0.28 : 0.26)));

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom', 'left', 'right']}>
      <Rosace />
      <View style={styles.barre}>
        {index < DERNIERE && (
          <Pressable
            onPress={terminer}
            hitSlop={12}
            style={({ pressed }) => [styles.passer, pressed && { opacity: 0.5 }]}
            accessibilityRole="button"
            accessibilityLabel="Passer la présentation">
            <Text style={styles.passerTexte}>Passer</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={defilement}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={apresDefilement}
        scrollEventThrottle={16}
        style={styles.pages}>
        {ETAPES.map((etape, i) => (
          <ScrollView
            key={etape.titre}
            style={{ width: largeur }}
            contentContainerStyle={[styles.etape, paysage && !tablette && styles.etapePaysage]}
            showsVerticalScrollIndicator={false}
            accessibilityElementsHidden={i !== index}
            importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}>
            <View
              style={styles.illustration}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              {etape.illustration(illustration)}
            </View>
            <View style={styles.textes}>
              <Text style={styles.titre} accessibilityRole="header">
                {etape.titre}
              </Text>
              <Text style={styles.texte}>{etape.texte}</Text>
            </View>
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.bas}>
        <View
          style={styles.points}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Étape ${index + 1} sur ${ETAPES.length}`}>
          {ETAPES.map((etape, i) => (
            <View key={etape.titre} style={[styles.point, i === index && styles.pointActif]} />
          ))}
        </View>

        <Pressable
          onPress={surPrincipal}
          disabled={attente}
          style={({ pressed }) => [styles.bouton, pressed && styles.boutonPresse]}
          accessibilityRole="button"
          accessibilityState={{ busy: attente }}>
          {attente ? (
            <ActivityIndicator color={Colors.onYellow} />
          ) : (
            <Text style={styles.boutonTexte}>{principal}</Text>
          )}
        </Pressable>

        <View style={styles.secondaireZone}>
          {secondaire && (
            <Pressable
              onPress={surSecondaire}
              disabled={attente}
              hitSlop={8}
              style={({ pressed }) => [styles.secondaire, pressed && { opacity: 0.5 }]}
              accessibilityRole="button">
              <Text style={styles.secondaireTexte}>{secondaire}</Text>
            </Pressable>
          )}
        </View>
      </View>

      <FeuilleLieu
        visible={villes}
        onFermer={() => {
          setVilles(false);
          allerA(index + 1);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
  barre: { height: 44, flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Spacing.three },
  passer: { minWidth: 64, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  passerTexte: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.emerald },
  pages: { flex: 1 },
  etape: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  // Téléphone en paysage : illustration à gauche, texte à droite.
  etapePaysage: { flexDirection: 'row', gap: Spacing.five },
  illustration: { alignItems: 'center', justifyContent: 'center' },
  textes: { width: '100%', maxWidth: 440, gap: Spacing.two, flexShrink: 1 },
  titre: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 31, color: Colors.emerald, textAlign: 'center' },
  texte: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 23, color: Colors.text, textAlign: 'center' },
  pastille: { backgroundColor: Colors.sand, alignItems: 'center', justifyContent: 'center' },
  contenus: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  contenu: {
    backgroundColor: Colors.sand,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bas: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
    gap: Spacing.three,
  },
  points: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  point: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  pointActif: { width: 22, backgroundColor: Colors.emerald },
  bouton: {
    minHeight: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  boutonPresse: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  boutonTexte: { fontFamily: Fonts.bold, fontSize: 16, color: Colors.onYellow },
  secondaireZone: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  secondaire: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.three },
  secondaireTexte: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.emerald },
});
