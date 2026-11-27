import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarreDuBas } from '@/components/barre-du-bas';
import { MiniLecteur } from '@/components/mini-lecteur';

// Barre du bas : Accueil, Coran, Prières, Plus (cahier des charges, Menu Plus),
// surmontée du lecteur réduit du Coran pendant une récitation.
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Paysage : le contenu évite l'encoche ; la barre du bas gère ses propres marges.
        sceneStyle: { paddingLeft: insets.left, paddingRight: insets.right },
      }}
      tabBar={(props) => (
        <>
          <MiniLecteur style={{ paddingLeft: insets.left + 16, paddingRight: insets.right + 16 }} />
          <BarreDuBas {...props} />
        </>
      )}>
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="coran" options={{ title: 'Coran' }} />
      <Tabs.Screen name="prieres" options={{ title: 'Prières' }} />
      <Tabs.Screen name="plus" options={{ title: 'Plus' }} />
    </Tabs>
  );
}
