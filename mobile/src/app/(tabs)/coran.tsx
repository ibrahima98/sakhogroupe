import { StyleSheet, View } from 'react-native';

import { ComingSoon } from '@/components/coming-soon';
import { Rosace } from '@/components/illustrations';
import { Colors } from '@/constants/theme';

export default function Screen() {
  return (
    <View style={styles.page}>
      <ComingSoon
        title="Le Saint Coran"
        description="114 sourates à lire et à écouter, avec traduction française."
        icon="book-outline"
      />
      <Rosace />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
});
