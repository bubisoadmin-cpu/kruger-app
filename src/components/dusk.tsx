// The warm evening colour behind screens that have no photo of their own.
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

import { Colors } from '@/constants/theme';

export const Dusk = () => (
  <LinearGradient colors={['#33242A', Colors.ground]} locations={[0, 0.4]} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} />
);
