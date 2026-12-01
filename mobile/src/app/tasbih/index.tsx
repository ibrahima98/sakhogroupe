import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { type ComponentProps, useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icone, estNomIcone, type NomIcone } from '@/components/icone';
import { Colors, Fonts, LargeurMax, Radius, Spacing } from '@/constants/theme';
import { useMaintenant } from '@/lib/prayer';
import { pageLecture } from '@/lib/mise-en-page';
import {
  basculerNuit,
  choisirTasbih,
  compter,
  enregistrerSeance,
  formatMinuteur,
  jourCle,
  reinitialiser,
  supprimerTasbih,
  tasbihActif,
  useTasbih,
} from '@/lib/tasbih';

const JOUR = {
  fond: Colors.background,
  texte: Colors.text,
  doux: Colors.textSecondary,
  carte: Colors.card,
  sable: Colors.sand,
};
const NUIT = {
  fond: '#012018',
  texte: Colors.sand,
  doux: Colors.textSecondary,
  carte: Colors.emeraldDeep,
  sable: Colors.emerald,
};

function vibrer(type: 'compte' | 'cible') {
  if (Platform.OS === 'web') return;
  if (type === 'cible') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

function Minuteur({ debut, couleur }: { debut: number | null; couleur: string }) {
  const maintenant = useMaintenant();
  const secondes = debut ? Math.max(0, Math.floor((maintenant.getTime() - debut) / 1000)) : 0;
  return <Text style={[styles.minuteurTexte, { color: couleur }]}>{formatMinuteur(secondes)}</Text>;
}

function Action({
  icon,
  label,
  couleur,
  onPress,
}: {
  icon: NomIcone | ComponentProps<typeof Ionicons>['name'];
  label: string;
  couleur: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.action} accessibilityLabel={label} hitSlop={6}>
      {estNomIcone(icon) ? <Icone nom={icon} couleur={couleur} /> : <Ionicons name={icon} size={24} color={couleur} />}
    </Pressable>
  );
}

export default function TasbihScreen() {
  // L'écran ne s'éteint pas pendant le dhikr. Quitter la page avant l'activation
  // (sortie rapide) ne doit pas lever d'erreur : avertissements de désactivation ignorés.
  useKeepAwake('tasbih', { suppressDeactivateWarnings: true });
  const etat = useTasbih();
  const tasbih = tasbihActif(etat);
  const c = etat.nuit ? NUIT : JOUR;
  const [choixOuvert, setChoixOuvert] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(null), 2000);
    return () => clearTimeout(id);
  }, [message]);

  const toucher = () => {
    const resultat = compter();
    if (tasbih.vibration || resultat === 'cible') vibrer(resultat);
    if (resultat === 'cible') setMessage(`Série ${etat.serie} terminée`);
  };

  const enregistrer = () => {
    setMessage(enregistrerSeance() ? 'Séance enregistrée' : 'Rien à enregistrer');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.fond }]} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: c.fond },
          headerTintColor: etat.nuit ? Colors.sand : Colors.emerald,
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.contenu, pageLecture]}>
        <View style={styles.haut}>
          <Pressable style={[styles.mesTasbih, { backgroundColor: c.sable }]} onPress={() => setChoixOuvert(true)}>
            <Text style={[styles.mesTasbihTexte, { color: c.texte }]} numberOfLines={1}>
              Mes tasbih : {tasbih.nom}
            </Text>
            <Ionicons name="chevron-down" size={14} color={c.texte} />
          </Pressable>
          <Pressable style={styles.creer} onPress={() => router.push('/tasbih/creer')}>
            <Ionicons name="add" size={16} color={Colors.onYellow} />
            <Text style={styles.creerTexte}>Créer</Text>
          </Pressable>
        </View>

        <View style={styles.infos}>
          <Text style={[styles.info, { color: c.texte }]}>Série : {etat.serie}</Text>
          <Text style={[styles.info, { color: c.texte }]}>Cible : {tasbih.cible}</Text>
        </View>

        <Text style={[styles.dhikr, { color: etat.nuit ? Colors.yellow : Colors.emerald }]}>{tasbih.texte}</Text>
        {!!tasbih.sens && <Text style={[styles.sens, { color: c.texte }]}>{tasbih.sens}</Text>}

        <View style={[styles.minuteur, { backgroundColor: c.carte, borderColor: c.sable }]}>
          <Minuteur debut={etat.debut} couleur={c.texte} />
        </View>

        <Text style={[styles.compteurLabel, { color: c.texte }]}>Compteur</Text>
        <Pressable onPress={toucher} accessibilityRole="button" accessibilityLabel="Compter un dhikr">
          <Text style={styles.compteur}>{String(etat.compteur).padStart(3, '0')}</Text>
        </Pressable>

        <Pressable
          onPress={toucher}
          style={({ pressed }) => [styles.zone, { backgroundColor: c.sable }, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Toucher pour compter">
          {({ pressed }) => (
            <>
              <Text style={[styles.zoneTexte, { color: c.doux }]}>Toucher</Text>
              <View style={[styles.bouton, pressed && { transform: [{ scale: 0.92 }] }]} />
              <Text style={[styles.zoneTexte, { color: c.doux }]}>Toucher</Text>
            </>
          )}
        </Pressable>

        <Text style={[styles.message, { color: etat.nuit ? Colors.yellow : Colors.gold }]}>{message ?? ' '}</Text>

        <View style={[styles.actions, { backgroundColor: c.carte, borderColor: c.sable }]}>
          <Action icon="reinitialiser" label="Réinitialiser" couleur={c.texte} onPress={reinitialiser} />
          <Action icon="telecharger" label="Enregistrer la séance" couleur={c.texte} onPress={enregistrer} />
          <Action
            icon="time-outline"
            label="Historique"
            couleur={c.texte}
            onPress={() => router.push('/tasbih/historique')}
          />
          <Action
            icon={etat.nuit ? 'sunny-outline' : 'mode_nuit'}
            label={etat.nuit ? 'Mode jour' : 'Mode nuit'}
            couleur={c.texte}
            onPress={basculerNuit}
          />
        </View>

        <Text style={[styles.total, { color: c.doux }]}>
          Aujourd’hui : {etat.parJour[jourCle()] ?? 0} dhikr · Séance : {etat.totalSeance}
        </Text>
      </ScrollView>

      <Modal visible={choixOuvert} transparent animationType="slide" onRequestClose={() => setChoixOuvert(false)}>
        <Pressable style={styles.voile} onPress={() => setChoixOuvert(false)} accessibilityLabel="Fermer" />
        <SafeAreaView edges={['bottom']} style={styles.feuille}>
          <Text style={styles.feuilleTitre}>Mes tasbih</Text>
          <ScrollView style={{ maxHeight: 420 }}>
            {etat.tasbihs.map((t) => (
              <View key={t.id} style={styles.choix}>
                <Pressable
                  style={styles.choixCorps}
                  onPress={() => {
                    choisirTasbih(t.id);
                    setChoixOuvert(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: t.id === tasbih.id }}>
                  <Text style={styles.choixNom}>{t.nom}</Text>
                  <Text style={styles.choixDetails} numberOfLines={1}>
                    {t.texte} · cible {t.cible}
                  </Text>
                </Pressable>
                {t.id === tasbih.id && <Ionicons name="checkmark" size={20} color={Colors.emerald} />}
                {t.perso && (
                  <Pressable
                    onPress={() => supprimerTasbih(t.id)}
                    hitSlop={8}
                    accessibilityLabel={`Supprimer ${t.nom}`}>
                    <Ionicons name="trash-outline" size={20} color={Colors.danger} />
                  </Pressable>
                )}
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  contenu: { padding: Spacing.three, gap: Spacing.three, alignItems: 'stretch' },
  haut: { flexDirection: 'row', gap: Spacing.two },
  mesTasbih: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  mesTasbihTexte: { fontFamily: Fonts.medium, fontSize: 13, flexShrink: 1 },
  creer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
  },
  creerTexte: { fontFamily: Fonts.bold, fontSize: 13, color: Colors.onYellow },
  infos: { flexDirection: 'row', justifyContent: 'space-between' },
  info: { fontFamily: Fonts.regular, fontSize: 13 },
  dhikr: { fontFamily: Fonts.arabic, fontSize: 40, lineHeight: 72, textAlign: 'center' },
  sens: { fontFamily: Fonts.regular, fontSize: 14, textAlign: 'center', marginTop: -Spacing.three },
  minuteur: {
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  minuteurTexte: { fontFamily: Fonts.medium, fontSize: 15 },
  compteurLabel: { fontFamily: Fonts.medium, fontSize: 18, textAlign: 'center', marginTop: Spacing.two },
  compteur: {
    fontFamily: Fonts.extrabold,
    fontSize: 118,
    lineHeight: 132,
    letterSpacing: -6,
    color: Colors.goldCounter,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  zone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three - 4,
    marginHorizontal: Spacing.four,
  },
  zoneTexte: { fontFamily: Fonts.regular, fontSize: 12 },
  // Bulle jaune lumineuse de la référence.
  bouton: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: '#FDBA22',
    shadowColor: Colors.yellow,
    shadowOpacity: 0.6,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  message: { fontFamily: Fonts.medium, fontSize: 13, textAlign: 'center', marginTop: -Spacing.two },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderRadius: 30,
    paddingVertical: Spacing.three + 2,
    marginHorizontal: Spacing.four,
    shadowColor: Colors.emerald,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  action: { padding: Spacing.one },
  total: { fontFamily: Fonts.regular, fontSize: 12, textAlign: 'center' },

  voile: { flex: 1, backgroundColor: 'rgba(13, 58, 45, 0.35)' },
  feuille: {
    width: '100%',
    maxWidth: LargeurMax,
    alignSelf: 'center',
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  feuilleTitre: { fontFamily: Fonts.semibold, fontSize: 16, color: Colors.text },
  choix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  choixCorps: { flex: 1 },
  choixNom: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.text },
  choixDetails: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
});
