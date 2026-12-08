import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LecteurYoutube } from '@/components/lecteur-youtube';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { ouvrirLien } from '@/lib/liens';
import { LARGEUR_LECTURE, rangeeCentree, useMiseEnPage } from '@/lib/mise-en-page';
import { CHAINES, TAILLE_MIN_LECTEUR } from '@/lib/videos';

/** Vidéos des chaînes YouTube de la communauté, lues dans l'app (lecteur officiel YouTube). */
export default function VideosScreen() {
  const [id, setId] = useState(CHAINES[0].id);
  const [erreur, setErreur] = useState(false);
  const chaine = CHAINES.find((c) => c.id === id) ?? CHAINES[0];
  const { largeur: ecran, marge, tablette } = useMiseEnPage();

  // Téléphone : lecteur d'un bord à l'autre (plus de 200 pt de haut, minimum YouTube) ;
  // tablette : colonne de lecture centrée.
  const largeur = tablette ? Math.min(ecran - 2 * marge, LARGEUR_LECTURE) : ecran;
  const hauteur = Math.max(TAILLE_MIN_LECTEUR, Math.round((largeur * 9) / 16));

  const choisir = (nouveau: string) => {
    if (nouveau === id) return;
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setErreur(false);
    setId(nouveau);
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.contenu}>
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
              onPress={() => choisir(c.id)}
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
            <Text style={styles.erreurTexte}>Les vidéos ne peuvent pas être lues pour le moment.</Text>
            <Pressable onPress={() => setErreur(false)} style={styles.bouton} accessibilityRole="button">
              <Text style={styles.boutonTexte}>Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <LecteurYoutube
            key={chaine.playlist}
            playlist={chaine.playlist}
            largeur={largeur}
            hauteur={hauteur}
            onErreur={() => setErreur(true)}
          />
        )}
      </View>

      <View style={[styles.fiche, { marginHorizontal: marge }]}>
        <Text style={styles.nom}>{chaine.nom}</Text>
        <Text style={styles.description}>{chaine.description}</Text>
        <Text style={styles.aide}>
          Les dernières vidéos de la chaîne s’enchaînent dans le lecteur. Touchez l’icône de liste en haut du lecteur
          pour choisir une vidéo. Une connexion internet est nécessaire.
        </Text>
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
  fiche: {
    width: '100%',
    maxWidth: LARGEUR_LECTURE,
    alignSelf: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  nom: { fontFamily: Fonts.bold, fontSize: 17, color: Colors.emerald },
  description: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.text },
  aide: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19, color: Colors.textSecondary },
  lien: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  lienTexte: { fontFamily: Fonts.semibold, fontSize: 14, color: Colors.emerald, flex: 1 },
});
