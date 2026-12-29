// The warm evening colour behind screens that have no photo of their own.
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

import { Colors } from '@/constants/theme';

export const Dusk = () => (
  <LinearGradient colors={['#4A2B33', '#35222B', Colors.ground]} locations={[0, 0.32, 0.8]} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} />
);
