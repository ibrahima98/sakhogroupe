import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useMiseEnPage } from '@/lib/mise-en-page';

/** Nombre d'éléments par page des listes longues : divisible par 1, 2, 3 et 4 colonnes. */
export const PAR_PAGE = 12;

/**
 * Page courante lue dans l'adresse (`?page=3`) : le bouton retour, le lien partagé et la
 * version web retrouvent la même page. Tout ce qui n'est pas un entier positif vaut 1.
 */
export function usePageRoute(): [number, (page: number) => void] {
  const { page } = useLocalSearchParams<{ page?: string }>();
  const n = Number(page);
  const courante = Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
  return [courante, (p) => router.setParams({ page: p > 1 ? String(p) : undefined })];
}

/** Découpe une liste locale (favoris, téléchargements…) en pages, comme le fait l'API. */
export function paginerLocal<T>(elements: T[], page: number, parPage = PAR_PAGE) {
  const pages = Math.max(1, Math.ceil(elements.length / parPage));
  const p = Math.min(page, pages);
  return { elements: elements.slice((p - 1) * parPage, p * parPage), total: elements.length, page: p, pages };
}

type Numero = number | 'avant' | 'apres';

/** 1 … 4 5 6 … 13 : premières et dernières pages toujours visibles, voisines de la page courante. */
export function numerosVisibles(page: number, pages: number, voisins: number): Numero[] {
  const garder = new Set([1, pages]);
  for (let i = page - voisins; i <= page + voisins; i++) if (i >= 1 && i <= pages) garder.add(i);
  const tries = [...garder].sort((a, b) => a - b);
  const resultat: Numero[] = [];
  tries.forEach((n, i) => {
    const precedent = tries[i - 1];
    // Un seul numéro manquant s'affiche plutôt que « … » (même place, plus utile).
    if (precedent !== undefined && n - precedent === 2) resultat.push(n - 1);
    else if (precedent !== undefined && n - precedent > 2) resultat.push(n < page ? 'avant' : 'apres');
    resultat.push(n);
  });
  return resultat;
}

type Props = {
  page: number;
  pages: number;
  total: number;
  /** Nom des éléments au pluriel : « livres », « publications »… */
  libelle: string;
  onChange: (page: number) => void;
};

/** Navigation par pages des listes longues (précédente, numéros, suivante). */
export function Pagination({ page, pages, total, libelle, onChange }: Props) {
  const { largeur } = useMiseEnPage();
  if (pages <= 1) {
    return total > 0 ? <Text style={styles.resume}>{`${total} ${libelle}`}</Text> : null;
  }
  // Petit téléphone : une voisine de chaque côté ; tablette : deux.
  const numeros = numerosVisibles(page, pages, largeur < 400 ? 1 : 2);
  const aller = (p: number) => {
    if (p < 1 || p > pages || p === page) return;
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    onChange(p);
  };

  return (
    <View style={styles.bloc} accessibilityRole="toolbar" accessibilityLabel="Pages">
      <View style={styles.ligne}>
        <Fleche sens="precedente" desactive={page === 1} onPress={() => aller(page - 1)} />
        {numeros.map((n) =>
          typeof n === 'number' ? (
            <Pressable
              key={n}
              onPress={() => aller(n)}
              style={({ pressed }) => [styles.numero, n === page && styles.numeroActif, pressed && styles.appui]}
              accessibilityRole="button"
              accessibilityState={{ selected: n === page }}
              accessibilityLabel={`Page ${n}${n === page ? ', page actuelle' : ''}`}>
              <Text style={[styles.numeroTexte, n === page && styles.numeroTexteActif]}>{n}</Text>
            </Pressable>
          ) : (
            <Text key={n} style={styles.points} importantForAccessibility="no">
              …
            </Text>
          ),
        )}
        <Fleche sens="suivante" desactive={page === pages} onPress={() => aller(page + 1)} />
      </View>
      <Text style={styles.resume}>{`Page ${page} sur ${pages} · ${total} ${libelle}`}</Text>
    </View>
  );
}

function Fleche({
  sens,
  desactive,
  onPress,
}: {
  sens: 'precedente' | 'suivante';
  desactive: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive}
      style={({ pressed }) => [styles.numero, styles.fleche, desactive && styles.desactive, pressed && styles.appui]}
      accessibilityRole="button"
      accessibilityState={{ disabled: desactive }}
      accessibilityLabel={sens === 'precedente' ? 'Page précédente' : 'Page suivante'}>
      <Ionicons name={sens === 'precedente' ? 'chevron-back' : 'chevron-forward'} size={20} color={Colors.emerald} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bloc: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one + 2,
    flexWrap: 'wrap',
  },
  // 44 points : taille tactile minimale recommandée (iOS, WCAG).
  numero: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  numeroActif: { backgroundColor: Colors.emerald, borderColor: Colors.emerald },
  fleche: { backgroundColor: Colors.sand, borderColor: Colors.sand },
  desactive: { opacity: 0.35 },
  appui: { opacity: 0.6 },
  numeroTexte: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.emerald },
  numeroTexteActif: { fontFamily: Fonts.bold, color: Colors.yellow },
  points: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.textSecondary, paddingHorizontal: 2 },
  resume: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});
