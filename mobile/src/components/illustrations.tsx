import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { Colors } from '@/constants/theme';

// Formes reprises telles quelles de la maquette d'accueil (SAKHO_tous_les_ecrans.svg).
export function Mosquee({ largeur = 148 }: { largeur?: number }) {
  return (
    <Svg width={largeur} height={(largeur * 142) / 148} viewBox="218 158 148 142">
      <Path d="M294 160a12 12 0 1 0 9 19 9.5 9.5 0 1 1 -9 -19z" fill="#6E9873" />
      <Path
        d="M253 224C250 202 268 194 282 184C288 180 291 178 294 172C297 178 300 180 306 184C320 194 337 202 334 224Z"
        fill={Colors.yellow}
      />
      <Ellipse cx="292" cy="228" rx="50" ry="9.5" fill="#F4CF5E" />
      <Path d="M251 232L337 232L335 247L253 247Z" fill="#6E9873" />
      <Path d="M218 265L266 234L268 300L218 300Z" fill={Colors.yellow} />
      <Path d="M266 234L365 252L365 300L268 300Z" fill={Colors.orange} />
      <Path d="M224 284v-14a6 7 0 0 1 12 0v14z M245 283v-14a6 7 0 0 1 12 0v14z" fill="#6E9873" />
      <Path d="M294 300v-27a23.5 23.5 0 0 1 47 0v27z" fill={Colors.sand} />
    </Svg>
  );
}

const PETALES = Array.from({ length: 12 }, (_, i) => i * 30);

/** Rosace dorée très légère, en haut à gauche des écrans (12 pétales et un cercle). */
export function Rosace() {
  return (
    <View
      pointerEvents="none"
      style={styles.rosace}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width={220} height={220} viewBox="-110 -110 220 220">
        <G fill="rgba(214, 181, 109, 0.1)" stroke="rgba(214, 181, 109, 0.38)" strokeWidth={1.4}>
          {PETALES.map((angle) => (
            <Ellipse key={angle} cx={0} cy={-44} rx={15} ry={40} transform={`rotate(${angle})`} />
          ))}
          <Circle r={22} fill="none" />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // Même position que dans les maquettes : centre à (65, 75), échelle 1,23.
  rosace: { position: 'absolute', top: 75 - 110, left: 65 - 110, transform: [{ scale: 1.227 }] },
});
