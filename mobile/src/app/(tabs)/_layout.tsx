import { Tabs } from 'expo-router/js-tabs';

import { BarreDuBas } from '@/components/barre-du-bas';

// Barre du bas : Accueil, Coran, Prières, Plus (cahier des charges, Menu Plus).
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <BarreDuBas {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="coran" options={{ title: 'Coran' }} />
      <Tabs.Screen name="prieres" options={{ title: 'Prières' }} />
      <Tabs.Screen name="plus" options={{ title: 'Plus' }} />
    </Tabs>
  );
}
