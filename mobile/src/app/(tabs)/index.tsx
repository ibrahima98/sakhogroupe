import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HadithDuJour } from '@/components/hadith-du-jour';
import { Icone } from '@/components/icone';
import { FeuilleSable } from '@/components/feuille-sable';
import { Mosquee } from '@/components/illustrations';
import { BandeauErreur } from '@/components/liste-publications';
import { Logo } from '@/components/logo';
import { useOuvrirPublication } from '@/components/ouvrir-publication';
import { Raccourcis } from '@/components/raccourcis';
import { SectionCarrousel } from '@/components/section-carrousel';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { formatDuree, formatHeure, prochainePriere, useMaintenant } from '@/lib/prayer';
import { usePreferences } from '@/lib/preferences';
import { usePublications } from '@/lib/publications';

// Invocations tirées du Coran (traduction à valider avec le client).
const INVOCATIONS = [
  {
    arabe: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    francais: 'Seigneur, accorde-nous belle part ici-bas et belle part dans l’au-delà, et protège-nous du châtiment du Feu.',
    source: 'Al-Baqara, 2:201',
  },
  {
    arabe: 'رَبِّ زِدْنِي عِلْمًا',
    francais: 'Seigneur, accrois mes connaissances.',
    source: 'Ta-Ha, 20:114',
  },
  {
    arabe: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    francais: 'Allah nous suffit ; Il est notre meilleur garant.',
    source: 'Al-Imran, 3:173',
  },
];

function invocationDuJour(date: Date) {
  const jour = Math.floor(date.getTime() / 86_400_000);
  return INVOCATIONS[jour % INVOCATIONS.length];
}

/** Bloc prière de la maquette : lieu, date, prochaine prière et mosquée sur le fond beige. */
function PrayerBanner() {
  const maintenant = useMaintenant();
  const { methodePriere, lieu } = usePreferences();
  const { nom, heure } = prochainePriere(lieu, maintenant, methodePriere);
  const jour = maintenant.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const semaine = maintenant.toLocaleDateString('fr-FR', { weekday: 'long' });

  return (
    <Pressable onPress={() => router.push('/prieres')} style={styles.priere} accessibilityRole="button">
      <View style={styles.mosquee} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Mosquee largeur={150} />
      </View>
      <View style={styles.priereHaut}>
        <View style={styles.lieu}>
          <Icone nom="localisation" taille={16} />
          <Text style={styles.lieuTexte} numberOfLines={1}>
            {lieu.nom}
          </Text>
        </View>
        <View style={styles.date}>
          <Text style={styles.dateJour}>{jour}</Text>
          <Text style={styles.dateSemaine}>{semaine}</Text>
        </View>
      </View>
      <Text style={styles.priereHeure}>{formatHeure(heure)}</Text>
      <Text style={styles.priereLabel}>Prochaine prière · {nom}</Text>
      <Text style={styles.priereReste}>Temps restant {formatDuree(heure.getTime() - maintenant.getTime())}</Text>
    </Pressable>
  );
}

function EnTete() {
  return (
    <View style={styles.enTete}>
      <Logo />
      <Pressable
        onPress={() => router.push('/reglages/notifications')}
        style={styles.cloche}
        accessibilityRole="button"
        accessibilityLabel="Notifications">
        <Icone nom="notifications" taille={22} />
      </Pressable>
    </View>
  );
}

function Invocation() {
  const inv = invocationDuJour(new Date());
  return (
    <View style={styles.invocation}>
      <Text style={styles.invTitre}>Invocation du jour</Text>
      <Text style={styles.arabe}>{inv.arabe}</Text>
      <Text style={styles.invFr}>{inv.francais}</Text>
      <Text style={styles.invSource}>{inv.source}</Text>
    </View>
  );
}

export default function AccueilScreen() {
  // Un seul appel pour toutes les sections ; chacune n'affiche que quelques cartes.
  const etat = usePublications({ limite: 50 });
  const { publications, chargement, erreur, depuisCache, actualiser } = etat;
  const { ouvrir, visionneuse } = useOuvrirPublication();

  const sections = [
    {
      titre: 'Vidéos',
      icon: 'video' as const,
      publications: publications.filter((p) => p.type === 'video'),
      voirPlus: '/publications?filtre=videos' as const,
    },
    {
      titre: 'Actualités',
      icon: 'article' as const,
      publications: publications.filter((p) => p.rubrique === 'actualite' && p.type === 'image'),
      voirPlus: '/publications?filtre=actualites' as const,
    },
    {
      titre: 'Voyages',
      icon: 'voyage' as const,
      publications: publications.filter((p) => p.rubrique === 'voyage'),
      voirPlus: '/voyage' as const,
    },
    {
      titre: 'Cours',
      icon: 'livres' as const,
      publications: publications.filter((p) => p.rubrique === 'cours'),
      voirPlus: '/livres?onglet=cours' as const,
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.contenu}
        refreshControl={<RefreshControl refreshing={chargement && publications.length > 0} onRefresh={actualiser} />}>
        <View style={styles.haut}>
          <EnTete />
          <PrayerBanner />
        </View>

        {/* Référence : tout le bas de l'accueil sur la feuille sable. */}
        <FeuilleSable>
          <View style={styles.bloc}>
            <Text style={styles.sectionTitre}>Toutes les fonctionnalités</Text>
            <Raccourcis />
            <HadithDuJour />
            {erreur && <BandeauErreur erreur={erreur} depuisCache={depuisCache} onReessayer={actualiser} />}
          </View>

          {sections.map((section) => (
            <SectionCarrousel key={section.titre} {...section} chargement={chargement} onOuvrir={ouvrir} />
          ))}

          <View style={styles.bloc}>
            <Invocation />
          </View>
        </FeuilleSable>
      </ScrollView>
      {visionneuse}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contenu: { flexGrow: 1, paddingTop: Spacing.two },
  haut: { gap: Spacing.three, paddingHorizontal: Spacing.three + 6 },
  bloc: { gap: Spacing.three, paddingHorizontal: Spacing.three + 6 },
  sectionTitre: { fontFamily: Fonts.bold, fontSize: 20, color: Colors.emerald },

  enTete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cloche: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priere: { minHeight: 200, gap: Spacing.one },
  // La mosquée repose sur le bord de la feuille sable, comme dans la référence.
  mosquee: { position: 'absolute', right: -Spacing.three - 6, bottom: 0 },
  priereHaut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.two },
  lieu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    width: '62%',
    height: 48,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
  },
  lieuTexte: { fontFamily: Fonts.regular, fontSize: 15, color: Colors.text, flexShrink: 1 },
  date: { alignItems: 'flex-start' },
  dateJour: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.text },
  dateSemaine: { fontFamily: Fonts.bold, fontSize: 13, color: Colors.text, textTransform: 'capitalize' },
  // ExtraBold 800 réservé à l'heure de prière (charte, typographie).
  priereHeure: { fontFamily: Fonts.extrabold, fontSize: 32, lineHeight: 42, color: Colors.emerald },
  priereLabel: { fontFamily: Fonts.bold, fontSize: 15, color: Colors.textSecondary },
  priereReste: { fontFamily: Fonts.regular, fontSize: 15, color: Colors.textSecondary },

  // Charte : texte arabe des invocations en blanc sur fond vert.
  invocation: {
    backgroundColor: Colors.emerald,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  arabe: { fontFamily: Fonts.arabic, fontSize: 22, lineHeight: 40, color: Colors.card, textAlign: 'right', writingDirection: 'rtl' },
  invTitre: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.card },
  invFr: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.sand },
  invSource: { fontFamily: Fonts.semibold, fontSize: 12, color: Colors.yellow },
});
