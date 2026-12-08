import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LecteurYoutube } from '@/components/lecteur-youtube';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { ouvrirLien } from '@/lib/liens';
import { LARGEUR_LECTURE, rangeeCentree, useMiseEnPage } from '@/lib/mise-en-page';
import { dateRelative } from '@/lib/publications';
import { CHAINES, TAILLE_MIN_LECTEUR, useVideosYoutube } from '@/lib/videos';

const ID_VIDEO = /^[\w-]{11}$/;

/**
 * Vidéos des chaînes YouTube de la communauté, lues dans l'app (lecteur officiel YouTube).
 * Paramètres optionnels : `chaine` (onglet ouvert) et `video` (vidéo à lire, depuis l'accueil).
 */
export default function VideosScreen() {
  const params = useLocalSearchParams<{ chaine?: string; video?: string }>();
  const [id, setId] = useState(CHAINES.some((c) => c.id === params.chaine) ? params.chaine! : CHAINES[0].id);
  const [video, setVideo] = useState(params.video && ID_VIDEO.test(params.video) ? params.video : undefined);
  const [erreur, setErreur] = useState(false);
  const chaine = CHAINES.find((c) => c.id === id) ?? CHAINES[0];
  const { videos, chargement } = useVideosYoutube({ chaine: chaine.id, limite: 15 });
  const { largeur: ecran, marge, tablette } = useMiseEnPage();
  const defilement = useRef<ComponentRef<typeof ScrollView>>(null);

  // Téléphone : lecteur d'un bord à l'autre (plus de 200 pt de haut, minimum YouTube) ;
  // tablette : colonne de lecture centrée.
  const largeur = tablette ? Math.min(ecran - 2 * marge, LARGEUR_LECTURE) : ecran;
  const hauteur = Math.max(TAILLE_MIN_LECTEUR, Math.round((largeur * 9) / 16));

  const vibrer = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
  };

  const choisirChaine = (nouveau: string) => {
    if (nouveau === id) return;
    vibrer();
    setErreur(false);
    setVideo(undefined);
    setId(nouveau);
  };

  const lire = (nouvelle: string) => {
    vibrer();
    setErreur(false);
    setVideo(nouvelle);
    // Le lecteur est en haut : on y remonte pour voir la vidéo choisie.
    defilement.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <ScrollView ref={defilement} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.contenu}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.puces, rangeeCentree, { paddingHorizontal: marge }]}
        accessibilityRole="tablist">
        {CHAINES.map((c) => {
          const actif = c.id === id;
          return (
            <Pressable
              key={c.id}
              onPress={() => choisirChaine(c.id)}
              style={[styles.puce, actif && styles.puceActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: actif }}>
              <Text style={[styles.puceTexte, actif && styles.puceTexteActif]}>{c.nom}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[styles.lecteur, { width: largeur, height: hauteur }, tablette && styles.lecteurArrondi]}>
        {erreur ? (
          <View style={styles.erreur}>
            <Text style={styles.erreurTexte}>Cette vidéo ne peut pas être lue pour le moment.</Text>
            <Pressable onPress={() => setErreur(false)} style={styles.bouton} accessibilityRole="button">
              <Text style={styles.boutonTexte}>Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <LecteurYoutube
            playlist={chaine.playlist}
            video={video}
            largeur={largeur}
            hauteur={hauteur}
            onErreur={() => setErreur(true)}
          />
        )}
      </View>

      <View style={[styles.colonne, { paddingHorizontal: tablette ? 0 : marge }]}>
        <View style={styles.fiche}>
          <Text style={styles.nom}>{chaine.nom}</Text>
          <Text style={styles.description}>{chaine.description}</Text>
          <Pressable
            onPress={() => ouvrirLien(chaine.url)}
            style={({ pressed }) => [styles.lien, pressed && { opacity: 0.6 }]}
            accessibilityRole="link"
            hitSlop={8}>
            <Ionicons name="logo-youtube" size={18} color={Colors.emerald} />
            <Text style={styles.lienTexte}>Voir la chaîne sur YouTube</Text>
            <Ionicons name="open-outline" size={16} color={Colors.textSecondary} />
          </Pressable>
        </View>

        <Text style={styles.titreListe} accessibilityRole="header">
          Dernières vidéos
        </Text>
        {chargement && videos.length === 0 ? (
          <ActivityIndicator color={Colors.emerald} style={styles.attente} />
        ) : videos.length === 0 ? (
          <Text style={styles.aide}>Les vidéos s’affichent avec une connexion internet.</Text>
        ) : (
          videos.map((v) => {
            const enCours = v.id === video;
            return (
              <Pressable
                key={v.id}
                onPress={() => lire(v.id)}
                style={({ pressed }) => [styles.ligne, enCours && styles.ligneActive, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityState={{ selected: enCours }}
                accessibilityLabel={`Lire : ${v.titre}, ${dateRelative(v.date)}`}>
                <View style={styles.miniatureBox}>
                  <Image source={v.miniature} style={styles.miniature} contentFit="cover" transition={150} />
                  <View style={styles.play}>
                    <Ionicons name={enCours ? 'volume-high' : 'play'} size={14} color={Colors.card} />
                  </View>
                </View>
                <View style={styles.ligneTextes}>
                  <Text style={styles.ligneTitre} numberOfLines={2}>
                    {v.titre}
                  </Text>
                  <Text style={styles.ligneDate}>{enCours ? 'En lecture' : dateRelative(v.date)}</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { paddingTop: Spacing.two, paddingBottom: Spacing.five, gap: Spacing.three },
  puces: { gap: Spacing.two },
  puce: {
    backgroundColor: Colors.sand,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
  },
  puceActive: { backgroundColor: Colors.yellow },
  puceTexte: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.emerald },
  puceTexteActif: { fontFamily: Fonts.bold, color: Colors.onYellow },
  lecteur: { alignSelf: 'center', backgroundColor: '#000', overflow: 'hidden' },
  lecteurArrondi: { borderRadius: Radius.md },
  erreur: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.three },
  erreurTexte: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.sand, textAlign: 'center' },
  bouton: {
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + 2,
  },
  boutonTexte: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.onYellow },
  colonne: { width: '100%', maxWidth: LARGEUR_LECTURE, alignSelf: 'center', gap: Spacing.two },
  fiche: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.two },
  nom: { fontFamily: Fonts.bold, fontSize: 17, color: Colors.emerald },
  description: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.text },
  lien: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  lienTexte: { fontFamily: Fonts.semibold, fontSize: 14, color: Colors.emerald, flex: 1 },
  titreListe: { fontFamily: Fonts.bold, fontSize: 18, color: Colors.emerald, marginTop: Spacing.two },
  attente: { paddingVertical: Spacing.four },
  aide: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19, color: Colors.textSecondary },
  ligne: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.two,
  },
  ligneActive: { borderWidth: 1.5, borderColor: Colors.yellow },
  miniatureBox: { width: 128, aspectRatio: 16 / 9, borderRadius: Radius.sm, overflow: 'hidden' },
  miniature: { width: '100%', height: '100%', backgroundColor: Colors.skeleton },
  play: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ligneTextes: { flex: 1, gap: Spacing.one },
  ligneTitre: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20, color: Colors.text },
  ligneDate: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
});
