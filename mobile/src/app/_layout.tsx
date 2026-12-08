import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { DefaultTheme, router, Stack, ThemeProvider, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EnTetePage } from '@/components/en-tete-page';
import { MiniLecteur } from '@/components/mini-lecteur';
import { Colors } from '@/constants/theme';
import { usePositionAutomatique } from '@/lib/localisation';
import { preferences, usePreferences } from '@/lib/preferences';
import { useSynchroRappels } from '@/lib/rappels';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Colors.background,
    card: Colors.background,
    text: Colors.text,
    primary: Colors.emerald,
    border: Colors.border,
  },
};

export default function RootLayout() {
  useSynchroRappels();
  usePositionAutomatique();
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  // Les onglets placent le lecteur réduit au-dessus de leur barre ; la page de lecture a ses propres commandes.
  const lecteurEnBas =
    segments[0] !== '(tabs)' && segments[0] !== 'sourate' && segments[0] !== 'livre' && segments[0] !== 'bienvenue';
  const [loaded, error] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    Amiri_400Regular,
    Amiri_700Bold,
  });

  // Premier lancement : la présentation s'affiche avant l'accueil (écran de démarrage gardé
  // jusque-là, pour ne pas montrer l'accueil une fraction de seconde).
  const { presentationVue } = usePreferences();
  const prefsPretes = preferences.estPret();
  const pret = (loaded || !!error) && prefsPretes;
  useEffect(() => {
    if (!pret) return;
    if (!presentationVue && segments[0] !== 'bienvenue') router.replace('/bienvenue');
    SplashScreen.hideAsync();
  }, [pret, presentationVue, segments]);

  if (!pret) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <Stack
          screenOptions={{
            // En-tête de la maquette (titre gras à gauche) au lieu de l'en-tête natif centré.
            header: (props) => <EnTetePage {...props} />,
            headerTintColor: Colors.emerald,
            // Paysage : le contenu évite l'encoche ; l'en-tête gère ses propres marges.
            contentStyle: { backgroundColor: Colors.background, paddingLeft: insets.left, paddingRight: insets.right },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="bienvenue" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="sites" options={{ title: 'Nos sites' }} />
          <Stack.Screen name="publications" options={{ title: 'Publications' }} />
          <Stack.Screen name="videos" options={{ title: 'Vidéos' }} />
          <Stack.Screen name="tasbih/index" options={{ title: 'Compteur de tasbih' }} />
          <Stack.Screen name="tasbih/creer" options={{ title: 'Créer mon tasbih' }} />
          <Stack.Screen name="tasbih/historique" options={{ title: 'Historique' }} />
          <Stack.Screen name="livres" options={{ title: 'Livres et cours' }} />
          <Stack.Screen name="sourate/[numero]" options={{ title: 'Sourate' }} />
          <Stack.Screen name="livre/[id]" options={{ title: 'Livre' }} />
          <Stack.Screen name="voyage" options={{ title: 'Voyage' }} />
          <Stack.Screen name="reglages/index" options={{ title: 'Préférences' }} />
          <Stack.Screen name="reglages/methode-priere" options={{ title: 'Méthode de prière' }} />
          <Stack.Screen name="reglages/notifications" options={{ title: 'Notifications' }} />
          <Stack.Screen name="reglages/confidentialite" options={{ title: 'Confidentialité' }} />
          <Stack.Screen name="reglages/a-propos" options={{ title: 'À propos' }} />
        </Stack>
        {lecteurEnBas && (
          <MiniLecteur
            style={{
              paddingTop: 8,
              paddingBottom: Math.max(insets.bottom, 8),
              paddingLeft: insets.left + 16,
              paddingRight: insets.right + 16,
            }}
          />
        )}
      </View>
    </ThemeProvider>
  );
}
