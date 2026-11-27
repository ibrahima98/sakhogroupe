import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icone } from '@/components/icone';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import type { Position, Sourate } from '@/lib/coran';
import { ecouter, lectureOuPause, useAudioCoran } from '@/lib/coran-audio';

export function ouvrirSourate({ sourate, verset }: Partial<Position> & { sourate: number }) {
  router.push({
    pathname: '/sourate/[numero]',
    params: verset && verset > 1 ? { numero: String(sourate), verset: String(verset) } : { numero: String(sourate) },
  });
}

/** Tuile d'une sourate (maquette 03_coran) : numéro, versets, nom, boutons lire et écouter. */
export function CarteSourate({ sourate, largeur }: { sourate: Sourate; largeur: number }) {
  const audio = useAudioCoran();
  const enLecture = audio.sourate === sourate.numero && audio.enLecture;

  return (
    // Boutons frères et non imbriqués : chacun reste atteignable par VoiceOver et TalkBack.
    <View style={[styles.carte, { width: largeur }]}>
      <Pressable
        onPress={() => ouvrirSourate({ sourate: sourate.numero })}
        style={({ pressed }) => [styles.infos, pressed && styles.appuye]}
        accessibilityRole="button"
        accessibilityLabel={`Sourate ${sourate.numero}, ${sourate.nom}, ${sourate.versets} versets`}>
        <View style={styles.haut}>
          <Text style={styles.numero}>{sourate.numero}</Text>
          <Text style={styles.versets}>{sourate.versets} versets</Text>
        </View>
        <Text style={styles.nom} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          {sourate.nom}
        </Text>
        <Text style={styles.arabe} numberOfLines={1}>
          {sourate.arabe}
        </Text>
      </Pressable>
      <View style={styles.boutons}>
        <Pressable
          onPress={() => ouvrirSourate({ sourate: sourate.numero })}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Lire ${sourate.nom}`}>
          <Icone nom="coran" taille={30} />
        </Pressable>
        <Pressable
          onPress={() => (audio.sourate === sourate.numero ? lectureOuPause() : ecouter(sourate.numero))}
          style={styles.ecouter}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={enLecture ? `Mettre en pause ${sourate.nom}` : `Écouter ${sourate.nom}`}>
          <Icone nom={enLecture ? 'pause' : 'lecture'} taille={18} couleur={Colors.emerald} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.panel,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingBottom: Spacing.three,
    alignItems: 'center',
    gap: Spacing.one,
  },
  infos: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three - 4,
    paddingTop: Spacing.two + 2,
  },
  appuye: { opacity: 0.85 },
  haut: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between' },
  numero: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.textSecondary },
  versets: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  nom: { fontFamily: Fonts.bold, fontSize: 17, color: Colors.emerald, marginTop: Spacing.one },
  arabe: { fontFamily: Fonts.arabic, fontSize: 16, color: Colors.gold, lineHeight: 26 },
  boutons: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four, marginTop: Spacing.one },
  ecouter: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
});
