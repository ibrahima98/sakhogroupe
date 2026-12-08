import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { EMAIL_CONTACT } from '@/lib/contact';
import { pageLecture } from '@/lib/mise-en-page';

// Même texte que la page publique /confidentialite du serveur (lien des fiches App Store et Google Play).
const MISE_A_JOUR = '8 décembre 2026';
const SECTIONS = [
  {
    titre: 'Sans compte',
    texte:
      'Vous utilisez l’application sans créer de compte. Nous ne collectons ni votre nom, ni votre e-mail, ni votre numéro de téléphone.',
  },
  {
    titre: 'Localisation',
    texte:
      'Si vous l’autorisez, votre position sert uniquement à calculer les heures de prière, directement sur votre téléphone. Elle n’est jamais envoyée à nos serveurs. Vous pouvez aussi choisir une ville à la main, ou retirer l’autorisation dans les réglages du téléphone.',
  },
  {
    titre: 'Rappels de prière',
    texte:
      'Les rappels sont programmés sur votre téléphone. Aucune donnée n’est envoyée pour les afficher.',
  },
  {
    titre: 'Données gardées sur le téléphone',
    texte:
      'Vos préférences, vos tasbih, votre progression de lecture, les livres et sourates téléchargés et les derniers contenus consultés restent sur votre téléphone pour fonctionner hors ligne. Supprimer l’application les efface.',
  },
  {
    titre: 'Vidéos YouTube',
    texte:
      'Les vidéos sont lues avec le lecteur officiel de YouTube. Pendant la lecture, YouTube (Google) peut recueillir des informations selon sa propre politique de confidentialité : policies.google.com/privacy.',
  },
  {
    titre: 'Sites et services externes',
    texte:
      'Les publications, cours et offres de voyage renvoient vers les sites de SAKHO GROUP ou de ses partenaires (dont WhatsApp pour contacter l’agence). Ces services appliquent leur propre politique.',
  },
  {
    titre: 'Sécurité',
    texte:
      'Tous les échanges avec nos serveurs sont chiffrés (https). Nous ne vendons ni ne partageons aucune donnée, et l’application ne contient ni publicité ni suivi.',
  },
  {
    titre: 'Contact',
    texte: `Pour toute question : ${EMAIL_CONTACT}. Dernière mise à jour : ${MISE_A_JOUR}.`,
  },
];

export default function ConfidentialiteScreen() {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.contenu, pageLecture]}>
      {SECTIONS.map((s) => (
        <View key={s.titre} style={styles.carte}>
          <Text style={styles.titre}>{s.titre}</Text>
          <Text style={styles.texte}>{s.texte}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: Spacing.three, gap: Spacing.three },
  carte: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.three, gap: Spacing.one },
  titre: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.text },
  texte: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textSecondary },
});
