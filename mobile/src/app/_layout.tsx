import { Amiri_400Regular, Amiri_700Bold } from "@expo-google-fonts/amiri";
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/poppins";
import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { EnTetePage } from "@/components/en-tete-page";
import { Colors, LargeurMax } from "@/constants/theme";
import { useSynchroRappels } from "@/lib/rappels";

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
  const [loaded, error] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    Amiri_400Regular,
    Amiri_700Bold,
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      {/* Sur tablette, colonne centrée de LargeurMax ; sur téléphone, toute la largeur. */}
      <View style={styles.fond}>
        <View style={styles.colonne}>
          <Stack
            screenOptions={{
              // En-tête de la maquette (titre gras à gauche) au lieu de l'en-tête natif centré.
              header: (props) => <EnTetePage {...props} />,
              headerTintColor: Colors.emerald,
              contentStyle: { backgroundColor: Colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="sites" options={{ title: "Nos sites" }} />
            <Stack.Screen
              name="publications"
              options={{ title: "Publications" }}
            />
            <Stack.Screen
              name="tasbih/index"
              options={{ title: "Compteur de tasbih" }}
            />
            <Stack.Screen
              name="tasbih/creer"
              options={{ title: "Créer mon tasbih" }}
            />
            <Stack.Screen
              name="tasbih/historique"
              options={{ title: "Historique" }}
            />
            <Stack.Screen
              name="livres"
              options={{ title: "Livres et cours" }}
            />
            <Stack.Screen name="voyage" options={{ title: "Voyage" }} />
            <Stack.Screen
              name="reglages/index"
              options={{ title: "Préférences" }}
            />
            <Stack.Screen
              name="reglages/langue"
              options={{ title: "Langue" }}
            />
            <Stack.Screen
              name="reglages/methode-priere"
              options={{ title: "Méthode de prière" }}
            />
            <Stack.Screen
              name="reglages/notifications"
              options={{ title: "Notifications" }}
            />
            <Stack.Screen
              name="reglages/confidentialite"
              options={{ title: "Confidentialité" }}
            />
            <Stack.Screen
              name="reglages/a-propos"
              options={{ title: "À propos" }}
            />
            <Stack.Screen
              name="reglages/admin"
              options={{ title: "Espace administrateur" }}
            />
          </Stack>
        </View>
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: Colors.background },
  colonne: {
    flex: 1,
    width: "100%",
    maxWidth: LargeurMax,
    alignSelf: "center",
  },
});
