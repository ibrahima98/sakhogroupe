import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icone } from '@/components/icone';
import { InvocationDuJour } from '@/components/invocation-du-jour';
import { FeuilleSable } from '@/components/feuille-sable';
import { Mosquee } from '@/components/illustrations';
import { BandeauErreur } from '@/components/liste-publications';
import { Logo } from '@/components/logo';
import { useOuvrirPublication } from '@/components/ouvrir-publication';
import { Raccourcis } from '@/components/raccourcis';
import { SectionCarrousel } from '@/components/section-carrousel';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useMiseEnPage } from '@/lib/mise-en-page';
import { formatDuree, formatHeure, prochainePriere, useMaintenant } from '@/lib/prayer';
import { usePreferences } from '@/lib/preferences';
import { type Publication, usePublications } from '@/lib/publications';
import { PREFIXE_YOUTUBE, useVideosYoutube, versPublication } from '@/lib/videos';

/** Bloc prière de la maquette : lieu, date, prochaine prière et mosquée sur le fond beige. */
function PrayerBanner() {
  const maintenant = useMaintenant();
  const { methodePriere, lieu } = usePreferences();
  const { nom, heure } = prochainePriere(lieu, maintenant, methodePriere);
  const { tablette } = useMiseEnPage();
  const largeurMosquee = tablette ? 210 : 150;
  // Proportions de l'illustration (148 × 142).
  const hauteurMosquee = (largeurMosquee * 142) / 148;
  const jour = maintenant.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const semaine = maintenant.toLocaleDateString('fr-FR', { weekday: 'long' });

  return (
    // La hauteur suit celle de la mosquée pour qu'elle ne touche jamais la date (tablette).
    <Pressable
      onPress={() => router.push('/prieres')}
      style={[styles.priere, { minHeight: hauteurMosquee + Spacing.five }]}
      accessibilityRole="button">
      <View
        style={styles.mosquee}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Mosquee largeur={largeurMosquee} />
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

export default function AccueilScreen() {
  // Une requête par section (5 cartes chacune) : une rubrique très active (actualités)
  // ne cache jamais les vidéos, voyages et cours.
  const videosSites = usePublications({ type: 'video', limite: 5 });
  const youtube = useVideosYoutube({ limite: 5 });
  const actualites = usePublications({ rubriques: ['actualite'], type: 'image', limite: 5 });
  const voyages = usePublications({ rubriques: ['voyage'], limite: 5 });
  const cours = usePublications({ rubriques: ['cours'], limite: 5 });
  const etats = [videosSites, youtube, actualites, voyages, cours];
  const enErreur = etats.find((e) => e.erreur);
  const chargement = etats.some((e) => e.chargement);
  const dejaAffiche = etats.some((e) => (e.donnees?.length ?? 0) > 0);
  const actualiser = () => etats.forEach((e) => e.actualiser());
  const { ouvrir: ouvrirPublication, visionneuse } = useOuvrirPublication();
  // Vidéos YouTube des chaînes et vidéos des sites, les plus récentes d'abord.
  const videos = {
    chargement: youtube.chargement || videosSites.chargement,
    publications: [...youtube.videos.map(versPublication), ...videosSites.publications]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5),
  };
  // Une vidéo YouTube se lit dans l'app (écran Vidéos) ; le reste s'ouvre comme avant.
  const ouvrir = (p: Publication) => {
    if (p.id.startsWith(PREFIXE_YOUTUBE)) {
      const id = p.id.slice(PREFIXE_YOUTUBE.length);
      const chaine = youtube.videos.find((v) => v.id === id)?.chaine;
      router.push({ pathname: '/videos', params: { video: id, ...(chaine && { chaine }) } });
    } else ouvrirPublication(p);
  };
  const { marge } = useMiseEnPage();

  const sections = [
    { titre: 'Vidéos', icon: 'video' as const, etat: videos, voirPlus: '/videos' as const },
    {
      titre: 'Actualités',
      icon: 'article' as const,
      etat: actualites,
      voirPlus: '/publications?filtre=actualites' as const,
    },
    { titre: 'Voyages', icon: 'voyage' as const, etat: voyages, voirPlus: '/voyage' as const },
    { titre: 'Cours', icon: 'livres' as const, etat: cours, voirPlus: '/livres?onglet=cours' as const },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.contenu}
        refreshControl={<RefreshControl refreshing={chargement && dejaAffiche} onRefresh={actualiser} />}>
        <View style={[styles.haut, { paddingHorizontal: marge }]}>
          <EnTete />
          <PrayerBanner />
        </View>

        {/* Référence : tout le bas de l'accueil sur la feuille sable. */}
        <FeuilleSable>
          <View style={[styles.bloc, { paddingHorizontal: marge }]}>
            <Text style={styles.sectionTitre}>Toutes les fonctionnalités</Text>
            <Raccourcis />
            <InvocationDuJour />
            {enErreur?.erreur && (
              <BandeauErreur erreur={enErreur.erreur} depuisCache={enErreur.depuisCache} onReessayer={actualiser} />
            )}
          </View>

          {sections.map(({ etat, ...section }) => (
            <SectionCarrousel
              key={section.titre}
              {...section}
              publications={etat.publications}
              chargement={etat.chargement}
              onOuvrir={ouvrir}
            />
          ))}
        </FeuilleSable>
      </ScrollView>
      {visionneuse}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contenu: { flexGrow: 1, paddingTop: Spacing.two },
  haut: { gap: Spacing.three },
  bloc: { gap: Spacing.three },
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
  priere: { gap: Spacing.one },
  // La mosquée repose sur le bord de la feuille sable, comme dans la référence.
  mosquee: { position: 'absolute', right: -Spacing.three - 6, bottom: 0 },
  priereHaut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  lieu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    width: '62%',
    maxWidth: 420,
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
});
